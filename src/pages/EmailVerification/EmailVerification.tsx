import { useEffect, useRef, useState, type SubmitEvent } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { resendVerificationEmail, verifyEmail } from "../../api";
import "../Auth/auth.css";

export default function EmailVerification() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token");
  const verificationStarted = useRef(false);

  const [isLoading, setIsLoading] = useState(true);
  const [isVerified, setIsVerified] = useState(false);
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [isResending, setIsResending] = useState(false);

  useEffect(() => {
    if (!token) {
      setError("Le lien de vérification est absent ou invalide.");
      setIsLoading(false);
      return;
    }

    if (verificationStarted.current) return;
    verificationStarted.current = true;

    async function confirmEmail() {
      try {
        await verifyEmail(token!);
        setIsVerified(true);
      } catch (error) {
        setError(
          error instanceof Error
            ? error.message
            : "Impossible de vérifier votre adresse e-mail."
        );
      } finally {
        setIsLoading(false);
      }
    }

    confirmEmail();
  }, [token]);

  async function handleResend(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSuccess("");

    if (!email.trim()) {
      setError("Veuillez renseigner votre adresse e-mail.");
      return;
    }

    setIsResending(true);

    try {
      const response = await resendVerificationEmail(email);
      setSuccess(response.message);
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "Impossible de renvoyer l'e-mail de vérification."
      );
    } finally {
      setIsResending(false);
    }
  }

  return (
    <main className="auth-page">
      <section className="auth-container" style={{ maxWidth: "600px", gridTemplateColumns: "1fr" }}>
        <div className="auth-card">
          <h1 className="main-title">Vérification de votre adresse e-mail</h1>

          {isLoading && <p>Vérification en cours...</p>}

          {!isLoading && isVerified && (
            <>
              <p className="auth-success">
                Votre adresse e-mail a été vérifiée avec succès.
              </p>
              <p>Vous pouvez maintenant vous connecter à votre compte.</p>
              <Link to="/connexion" className="auth-submit">
                Se connecter
                </Link>
            </>
          )}

          {!isLoading && !isVerified && (
            <>
              {error && <p className="auth-error">{error}</p>}

              <p>
                Vous pouvez demander l'envoi d'un nouveau lien de vérification.
              </p>

              <form onSubmit={handleResend}>
                <div>
                  <label htmlFor="verification-email">Adresse e-mail</label>
                  <input
                    id="verification-email"
                    type="email"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    autoComplete="email"
                    required
                  />
                </div>

                {success && <p className="auth-success">{success}</p>}

                <button type="submit" disabled={isResending}>
                  {isResending ? "Envoi en cours..." : "Renvoyer le lien"}
                </button>
              </form>
            </>
          )}
        </div>
      </section>
    </main>
  );
}