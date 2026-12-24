export interface MondialRelayParcelShop {
  ID: string;
  Nom: string;
  Adresse1: string;
  Adresse2: string;
  CP: string;
  Ville: string;
  Pays: string;
  HoursHtmlTable?: string;
}

interface WidgetOptions {
  Target: string;
  Brand: string;
  Country: string;
  PostCode: string;
  City: string;
  Weight: number;
  ColLivMod: "24R" | "APM";
  Responsive: boolean;
  OnParcelShopSelected: (
    data: MondialRelayParcelShop
  ) => void;
  Theme?: "mondialrelay" | "inpost";
  ShowResultsOnMap?: boolean;
  CSS?: 0 | 1;
}

interface JQueryWidget {
  MR_ParcelShopPicker: (options: WidgetOptions) => void;
  trigger: (eventName: string, params?: object) => void;
}

interface JQueryStatic {
  (selector: string): JQueryWidget;
}

declare global {
  interface Window {
    jQuery?: JQueryStatic;
    $?: JQueryStatic;
  }
}

let widgetLoadingPromise: Promise<void> | null = null;

const loadScript = (src: string): Promise<void> =>
  new Promise((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(
      `script[src="${src}"]`
    );

    if (existing?.dataset.loaded === "true") {
      resolve();
      return;
    }

    const script = existing ?? document.createElement("script");

    const onLoad = () => {
      script.dataset.loaded = "true";
      resolve();
    };

    script.addEventListener("load", onLoad, { once: true });
    script.addEventListener(
      "error",
      () => reject(new Error(`Impossible de charger ${src}`)),
      { once: true }
    );

    if (!existing) {
      script.src = src;
      script.async = false;
      document.body.appendChild(script);
    }
  });

export const loadMondialRelayWidget = (): Promise<void> => {
  if (widgetLoadingPromise) {
    return widgetLoadingPromise;
  }

  widgetLoadingPromise = (async () => {
    const leafletCss =
      "https://unpkg.com/leaflet/dist/leaflet.css";

    if (!document.querySelector(`link[href="${leafletCss}"]`)) {
      const link = document.createElement("link");
      link.rel = "stylesheet";
      link.href = leafletCss;
      document.head.appendChild(link);
    }

    await loadScript(
      "https://ajax.googleapis.com/ajax/libs/jquery/2.2.4/jquery.min.js"
    );

    await loadScript(
      "https://unpkg.com/leaflet/dist/leaflet.js"
    );

    await loadScript(
      "https://widget.mondialrelay.com/parcelshop-picker/jquery.plugin.mondialrelay.parcelshoppicker.min.js"
    );
  })().catch((error) => {
    widgetLoadingPromise = null;
    throw error;
  });

  return widgetLoadingPromise;
};