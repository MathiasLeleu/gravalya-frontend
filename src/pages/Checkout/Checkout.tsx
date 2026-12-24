import { useState, useEffect, useRef } from "react";
import { useLocation } from "react-router-dom";
import "./checkout.css";

import { useAuthStore, getCartItemKey } from "../../store";

import {
  getMe,
  getShippingMethods,
  getShippingRates,
  createOrder,
  createCheckoutSession,
} from "../../api";

import type {
  IShippingMethod,
  IShippingRate,
  IRelayPoint,
} from "../../@types";

import {
  loadMondialRelayWidget,
  type MondialRelayParcelShop,
} from "../../utils/mondialRelayWidget";

export default function Checkout() {
  const cart = useAuthStore((state) => state.cart);

  const location = useLocation();

  const paymentCancelled =
    new URLSearchParams(location.search).get("payment") ===
    "cancelled";

  const [shippingMethod, setShippingMethod] = useState(1);

  const [shippingMethods, setShippingMethods] = useState<IShippingMethod[]>([]);
  const [shippingRates, setShippingRates] = useState<IShippingRate[]>([]);
  const [isRelayModalOpen, setIsRelayModalOpen] = useState(false);
  const [selectedRelayPoint, setSelectedRelayPoint] =
    useState<IRelayPoint | null>(null);
  const [relayMode, setRelayMode] = useState<"24R" | "APM">("24R");
  const [isRelayLoading, setIsRelayLoading] = useState(false);
  const [relayError, setRelayError] = useState("");

  const relayWidgetRef = useRef<HTMLDivElement>(null);

  const [formData, setFormData] = useState(() => {
    try {
      const savedFormData = sessionStorage.getItem(
        "gravelya-checkout-form"
      );

      if (savedFormData) {
        return {
          firstName: "",
          lastName: "",
          email: "",
          phone: "",
          address: "",
          address2: "",
          postalCode: "",
          city: "",
          country: "France",
          ...JSON.parse(savedFormData),
        };
      }
    } catch (error) {
      console.error(
        "Impossible de restaurer les informations de livraison :",
        error
      );
    }

    return {
      firstName: "",
      lastName: "",
      email: "",
      phone: "",
      address: "",
      address2: "",
      postalCode: "",
      city: "",
      country: "France",
    };
  });

  useEffect(() => {
    sessionStorage.setItem(
      "gravelya-checkout-form",
      JSON.stringify(formData)
    );
  }, [formData]);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const isSubmittingRef = useRef(false);
  const idempotencyKeyRef = useRef<string | null>(null);

  useEffect(() => {
    const loadCheckoutData = async () => {
      try {
        const [shippingMethodsData, shippingRatesData] = await Promise.all([
          getShippingMethods(),
          getShippingRates(),
        ]);

        setShippingMethods(shippingMethodsData);
        setShippingRates(shippingRatesData);

        const token = useAuthStore.getState().token;

        if (token) {
          const userData = await getMe();

          setFormData((current: typeof formData) => ({
            ...current,
            firstName: userData.user.firstName,
            lastName: userData.user.lastName,
            email: userData.user.email,
          }));
        }
      } catch (error) {
        console.error(error);
      }
    };

    loadCheckoutData();
  }, []);

  useEffect(() => {
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsRelayModalOpen(false);
      }
    };

    if (isRelayModalOpen) {
      document.addEventListener("keydown", handleEscape);
    }

    return () => {
      document.removeEventListener("keydown", handleEscape);
    };
  }, [isRelayModalOpen]);

  const handleChange = (
    event: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
  ) => {
    const { name, value } = event.target;

    setFormData((current: typeof formData) => ({
      ...current,
      [name]: value,
    }));
  };

  const handleSubmit = async () => {
    if (isSubmittingRef.current) return;

    isSubmittingRef.current = true;
    setIsSubmitting(true);

    try {
      const payload = {
        items: cart.map((item) => ({
          productId: item.product.id,
          quantity: item.quantity,
          customization: item.customization ?? {},
        })),

        customerEmail: formData.email,
        shippingMethodId: shippingMethod,
        shippingFirstName: formData.firstName,
        shippingLastName: formData.lastName,
        shippingCountry: formData.country,
        shippingAddress: formData.address,
        shippingAddress2: formData.address2 || undefined,
        shippingPostalCode: formData.postalCode,
        shippingCity: formData.city,
        shippingPhone: formData.phone,

        ...(isRelayDelivery && selectedRelayPoint
          ? {
              relayPoint: {
                relayPointId: selectedRelayPoint.relayPointId,
                relayPointName: selectedRelayPoint.relayPointName,
                relayPointAddress: selectedRelayPoint.relayPointAddress,
                relayPointPostalCode:
                  selectedRelayPoint.relayPointPostalCode,
                relayPointCity: selectedRelayPoint.relayPointCity,
                relayPointCountry: selectedRelayPoint.relayPointCountry,
              },
            }
          : {}),
      };

      const idempotencyKey =
        idempotencyKeyRef.current ?? crypto.randomUUID();

      idempotencyKeyRef.current = idempotencyKey;

      const order = await createOrder(payload, idempotencyKey);

      const checkout = await createCheckoutSession(
        order.id,
        idempotencyKey
      );

      if (!checkout.url) {
        throw new Error("Stripe n'a pas retourné d'URL de paiement.");
      }

      window.location.assign(checkout.url);
    } catch (error) {
      console.error(
        "Erreur lors de la création de la commande :",
        error
      );
    } finally {
      isSubmittingRef.current = false;
      setIsSubmitting(false);
    }
  };

  const cartSubtotal = cart.reduce(
    (total, item) =>
      total + Number(item.product.price) * item.quantity,
    0
  );

  const cartTotalWeightGrams = cart.reduce(
    (total, item) =>
      total + Number(item.product.weight) * item.quantity,
    0
  );

  const roundedCartWeightGrams = Math.ceil(cartTotalWeightGrams);

  const selectedShippingRate = shippingRates.find(
    (rate) =>
      rate.shippingMethodId === shippingMethod &&
      roundedCartWeightGrams >= Number(rate.minWeight) &&
      roundedCartWeightGrams <= Number(rate.maxWeight)
  );

  const selectedShippingMethod = shippingMethods.find(
    (method) => method.id === shippingMethod
  );

  const isRelayDelivery =
    selectedShippingMethod?.deliveryType === "Point relais";

  const shippingCost = selectedShippingRate
    ? Number(selectedShippingRate.cost)
    : 0;

  const cartTotal = cartSubtotal + shippingCost;


  useEffect(() => {
    if (!isRelayModalOpen) return;

    let cancelled = false;

    const initializeWidget = async () => {
      if (!formData.postalCode || !formData.city) {
        setRelayError(
          "Veuillez renseigner votre code postal et votre ville."
        );
        return;
      }

      const brand = import.meta.env.VITE_MONDIAL_RELAY_BRAND;

      if (!brand?.trim()) {
        setRelayError(
          "La configuration Mondial Relay est manquante."
        );
        return;
      }

      setIsRelayLoading(true);
      setRelayError("");

      try {
        await loadMondialRelayWidget();

        if (cancelled || !relayWidgetRef.current) return;

        if (!window.jQuery) {
          throw new Error("jQuery est indisponible.");
        }

        const widget = window.jQuery("#Zone_Widget");

        if (typeof widget.MR_ParcelShopPicker !== "function") {
          throw new Error("Le widget Mondial Relay est indisponible.");
        }

        relayWidgetRef.current.innerHTML = "";

        widget.MR_ParcelShopPicker({
          Target: "#mr-selected-parcelshop",
          Brand: brand.trim(),
          Country: "FR",
          PostCode: formData.postalCode,
          City: formData.city,
          Weight: roundedCartWeightGrams,
          ColLivMod: "24R",
          Responsive: true,

          OnParcelShopSelected: (data: MondialRelayParcelShop) => {
            if (cancelled) return;

            setSelectedRelayPoint({
              relayPointId: data.ID,
              relayPointName: data.Nom.trim(),
              relayPointAddress: [
                data.Adresse1,
                data.Adresse2,
              ]
                .filter((part) => part?.trim())
                .join(", "),
              relayPointPostalCode: data.CP,
              relayPointCity: data.Ville.trim(),
              relayPointCountry: "France",
              carrier: "Mondial Relay",
              distance: null,
              openingHours: data.HoursHtmlTable
                ? [data.HoursHtmlTable]
                : [],
            });

            setIsRelayModalOpen(false);
          },
        });
      } catch (error) {
        console.error("Erreur widget Mondial Relay :", error);

        if (!cancelled) {
          setRelayError(
            "Impossible de charger le widget Mondial Relay. Réessayez."
          );
        }
      } finally {
        if (!cancelled) {
          setIsRelayLoading(false);
        }
      }
    };

    initializeWidget();

    return () => {
      cancelled = true;

      if (relayWidgetRef.current) {
        relayWidgetRef.current.innerHTML = "";
      }
    };
  }, [
    isRelayModalOpen,
    formData.postalCode,
    formData.city,
    roundedCartWeightGrams,
  ]);

  return (
    <main className="checkout-page">

      {paymentCancelled && (
        <div className="checkout-payment-cancelled" role="alert">
          Le paiement a été annulé. Vous pouvez reprendre votre commande.
        </div>
      )}

      {/* ========================================
          HEADER
      ======================================== */}

      <header className="checkout-page-header">
        <h1 className="main-title">
          Finaliser ma commande
        </h1>

        <p className="checkout-page-introduction">
          Vérifiez vos informations avant de commander.
        </p>
      </header>


      {/* ========================================
          RÉCAPITULATIF MOBILE / TABLETTE
      ======================================== */}

      <details className="checkout-mobile-summary">

        <summary>
          <span>Votre commande</span>

          <strong>
            {cartTotal.toFixed(2).replace(".", ",")} €
          </strong>
        </summary>

        <div className="checkout-mobile-summary-content">

          {cart.map((item) => (
            <div
              key={getCartItemKey(item.product.id, item.customization)}
              className="checkout-mobile-summary-product"
            >
              <div>
                <strong>{item.product.name}</strong>

                {item.customization?.color && (
                  <span>Couleur : {item.customization.color}</span>
                )}

                {item.customization?.text && (
                  <span>Texte personnalisé : {item.customization.text}</span>
                )}

                <span>
                  {item.quantity} ×{" "}
                  {Number(item.product.price)
                    .toFixed(2)
                    .replace(".", ",")} €
                </span>
              </div>

              <strong>
                {(Number(item.product.price) * item.quantity)
                  .toFixed(2)
                  .replace(".", ",")} €
              </strong>
            </div>
          ))}

          <div className="checkout-mobile-summary-totals">

            <div className="checkout-mobile-summary-line">
              <span>Sous-total</span>

              <strong>
                {cartSubtotal.toFixed(2).replace(".", ",")} €
              </strong>
            </div>

            <div className="checkout-mobile-summary-line">
              <span>Livraison</span>

              <strong>
                {shippingCost.toFixed(2).replace(".", ",")} €
              </strong>
            </div>

            <div className="checkout-mobile-summary-total">
              <span>Total</span>

              <strong>
                {cartTotal.toFixed(2).replace(".", ",")} €
              </strong>
            </div>

          </div>

        </div>

      </details>


      {/* ========================================
          CONTENU
      ======================================== */}

      <div className="checkout-content">

        {/* ======================================
            FORMULAIRE
        ====================================== */}

        <section className="checkout-form-section">

          {/* INFORMATIONS PERSONNELLES */}

          <div className="checkout-section">

            <h2 className="sub-title">
              Informations personnelles
            </h2>

            <div className="checkout-form">

              <div className="checkout-form-row">

                <div className="checkout-form-field">
                  <label htmlFor="firstName">
                    Prénom *
                  </label>

                  <input
                    type="text"
                    id="firstName"
                    name="firstName"
                    value={formData.firstName}
                    onChange={handleChange}
                  />
                </div>

                <div className="checkout-form-field">
                  <label htmlFor="lastName">
                    Nom *
                  </label>

                  <input
                    type="text"
                    id="lastName"
                    name="lastName"
                    value={formData.lastName}
                    onChange={handleChange}
                  />
                </div>

              </div>

              <div className="checkout-form-field">
                <label htmlFor="email">
                  Email *
                </label>

                <input
                  type="email"
                  id="email"
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                />
              </div>

              <div className="checkout-form-field">
                <label htmlFor="phone">
                  Téléphone *
                </label>

                <input
                  type="tel"
                  id="phone"
                  name="phone"
                  value={formData.phone}
                  onChange={handleChange}
                />
              </div>

            </div>

          </div>


          {/* ADRESSE DE LIVRAISON */}

          <div className="checkout-section">

            <h2 className="sub-title">
              Adresse de livraison
            </h2>

            <div className="checkout-form">

              <div className="checkout-form-field">
                <label htmlFor="address">
                  Adresse *
                </label>

                <input
                  type="text"
                  id="address"
                  name="address"
                  value={formData.address}
                  onChange={handleChange}
                />
              </div>

              <div className="checkout-form-field">
                <label htmlFor="address2">
                  Complément d'adresse
                </label>

                <input
                  type="text"
                  id="address2"
                  name="address2"
                  value={formData.address2}
                  onChange={handleChange}
                />
              </div>

              <div className="checkout-form-row">

                <div className="checkout-form-field">
                  <label htmlFor="postalCode">
                    Code postal *
                  </label>

                  <input
                    type="text"
                    id="postalCode"
                    name="postalCode"
                    value={formData.postalCode}
                    onChange={handleChange}
                  />
                </div>

                <div className="checkout-form-field">
                  <label htmlFor="city">
                    Ville *
                  </label>

                  <input
                    type="text"
                    id="city"
                    name="city"
                    value={formData.city}
                    onChange={handleChange}
                  />
                </div>

              </div>

              <div className="checkout-form-field">
                <label htmlFor="country">
                  Pays *
                </label>

                <input
                  type="text"
                  id="country"
                  name="country"
                  value="France"
                  readOnly
                />
              </div>

            </div>

          </div>


          {/* MODE DE LIVRAISON */}

          <div className="checkout-section">

            <h2 className="sub-title">
              Mode de livraison
            </h2>

            <div className="checkout-shipping-methods">

              {[
                "Mondial Relay",
                "Lettre Suivie",
              ].map((shippingName) => {
                const methods = shippingMethods.filter((method) => {
                  if (method.name !== shippingName) {
                    return false;
                  }

                  return shippingRates.some(
                    (rate) =>
                      rate.shippingMethodId === method.id &&
                      roundedCartWeightGrams >= Number(rate.minWeight) &&
                      roundedCartWeightGrams <= Number(rate.maxWeight)
                  );
                });

                if (methods.length === 0) {
                  return null;
                }

                return (
                  <div
                    className="checkout-shipping-group"
                    key={shippingName}
                  >
                    <h3 className="low-title">
                      {shippingName}
                    </h3>

                    <div className="checkout-shipping-options-row">
                      {methods.map((method) => {
                        const rate = shippingRates.find(
                          (rate) =>
                            rate.shippingMethodId === method.id &&
                            roundedCartWeightGrams >= Number(rate.minWeight) &&
                            roundedCartWeightGrams <= Number(rate.maxWeight)
                        );

                        return (
                          <label
                            className="checkout-shipping-option"
                            key={method.id}
                          >
                            <input
                              type="radio"
                              name="shippingMethod"
                              value={method.id}
                              checked={shippingMethod === method.id}
                              onChange={() => {
                                setShippingMethod(method.id);
                                setSelectedRelayPoint(null);
                              }}
                            />

                            <span className="checkout-shipping-option-content">
                              <strong>{method.deliveryType}</strong>

                              <small>
                                {rate
                                  ? `${Number(rate.cost).toFixed(2).replace(".", ",")} €`
                                  : "Indisponible"}
                              </small>
                            </span>
                          </label>
                        );
                      })}
                    </div>
                  </div>
                );
              })}

            </div>


            {isRelayDelivery && (
              <div className="checkout-relay-point">

                <h3 className="low-title">
                  Point relais
                </h3>

                <div className="checkout-relay-point-card">

                  {selectedRelayPoint ? (
                    <div>

                      <strong>
                        {selectedRelayPoint.relayPointName}
                      </strong>

                      <p>
                        {selectedRelayPoint.relayPointAddress}
                        <br />

                        {selectedRelayPoint.relayPointPostalCode}{" "}
                        {selectedRelayPoint.relayPointCity}

                        <br />

                        {selectedRelayPoint.relayPointCountry}
                      </p>

                    </div>
                  ) : (
                    <div>

                      <strong>
                        Aucun point relais sélectionné
                      </strong>

                      <p>
                        Choisissez un point relais pour continuer.
                      </p>

                    </div>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      setRelayError("");
                      setIsRelayModalOpen(true);
                    }}
                  >
                    {selectedRelayPoint
                      ? "Modifier"
                      : "Choisir"}
                  </button>

                </div>

              </div>
            )}


            {isRelayModalOpen && (
              <div className="checkout-relay-modal-overlay">

                <div className="checkout-relay-modal">

                  <div className="checkout-relay-modal-header">

                    <h2 className="sub-title">
                      Choisir un point relais
                    </h2>

                    <button
                      type="button"
                      onClick={() =>
                        setIsRelayModalOpen(false)
                      }
                    >
                      ×
                    </button>

                  </div>

                  <div className="checkout-relay-modal-content">

                    <p>Choisissez le type de point de retrait :</p>

                    <div className="checkout-relay-mode-selector">
                      <button
                        type="button"
                        className={relayMode === "24R" ? "active" : ""}
                        onClick={() => {
                          setRelayMode("24R");
                          setSelectedRelayPoint(null);

                          window.jQuery?.("#Zone_Widget").trigger("MR_SetParams", {
                            ColLivMod: "24R",
                          });
                        }}
                      >
                        Point Relais
                      </button>

                      <button
                        type="button"
                        className={relayMode === "APM" ? "active" : ""}
                        onClick={() => {
                          setRelayMode("APM");
                          setSelectedRelayPoint(null);

                          window.jQuery?.("#Zone_Widget").trigger("MR_SetParams", {
                            ColLivMod: "APM",
                          });
                        }}
                      >
                        Locker
                      </button>
                    </div>

                    {isRelayLoading && (
                      <p>Chargement du widget Mondial Relay...</p>
                    )}

                    {relayError && <p>{relayError}</p>}

                    <input
                      type="hidden"
                      id="mr-selected-parcelshop"
                    />

                    <div
                      id="Zone_Widget"
                      ref={relayWidgetRef}
                    />

                  </div>

                </div>

              </div>
            )}

          </div>

          {/* PAIEMENT */}

          <div className="checkout-section">

              <h2 className="sub-title">
                  Paiement
              </h2>

              <div className="checkout-payment">

                  <h3 className="low-title">
                      Carte bancaire
                  </h3>

                  <p>
                      Le paiement sera effectué sur notre page sécurisée Stripe,
                      après validation de votre commande.
                  </p>

                  <p className="checkout-payment-security">
                      <span aria-hidden="true">🔒 </span>
                      Vos informations bancaires sont saisies directement sur Stripe
                      et ne sont pas enregistrées par Gravelya Studio.
                  </p>

              </div>

          </div>

        </section>


        {/* ======================================
            RÉCAPITULATIF PRINCIPAL
        ====================================== */}

        <aside className="checkout-summary">

          <h2 className="sub-title">
            Récapitulatif
          </h2>

          <div className="checkout-summary-products">

            {cart.map((item) => (
              <div
                key={getCartItemKey(item.product.id, item.customization)}
                className="checkout-summary-product"
              >
                <div>
                  <strong>{item.product.name}</strong>

                  {item.customization?.color && (
                    <span>Couleur : {item.customization.color}</span>
                  )}

                  {item.customization?.text && (
                    <span>Texte personnalisé : {item.customization.text}</span>
                  )}

                  <span>
                    {item.quantity} ×{" "}
                    {Number(item.product.price)
                      .toFixed(2)
                      .replace(".", ",")} €
                  </span>
                </div>

                <strong>
                  {(Number(item.product.price) * item.quantity)
                    .toFixed(2)
                    .replace(".", ",")} €
                </strong>
              </div>
            ))}

          </div>

          <div className="checkout-summary-totals">

            <div className="checkout-summary-line">

              <span>
                Sous-total
              </span>

              <strong>
                {cartSubtotal.toFixed(2).replace(".", ",")} €
              </strong>

            </div>

            <div className="checkout-summary-line">

              <span>
                Livraison
              </span>

              <strong>
                {shippingCost.toFixed(2).replace(".", ",")} €
              </strong>

            </div>

            <div className="checkout-summary-total">

              <span>
                Total
              </span>

              <strong>
                {cartTotal.toFixed(2).replace(".", ",")} €
              </strong>

            </div>

          </div>

          <button
            type="button"
            className="checkout-submit-button"
            onClick={handleSubmit}
            disabled={isSubmitting}
          >
            {isSubmitting ? "Commande en cours..." : "Passer la commande"}
          </button>

        </aside>

      </div>

    </main>
  );
}