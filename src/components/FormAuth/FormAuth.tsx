import { useState, type SubmitEvent } from "react";
import { registerUser, resendVerificationEmail } from "../../api";

export default function FormAuth() {
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [isResending, setIsResending] = useState(false);
  const [resendSuccess, setResendSuccess] = useState("");

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();

    setError("");
    setSuccess("");

    if (
      !firstName ||
      !lastName ||
      !email ||
      !password ||
      !confirmPassword
    ) {
      setError("Tous les champs sont requis.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Le mot de passe et sa confirmation ne correspondent pas.");
      return;
    }

    setIsLoading(true);

    try {
        const response = await registerUser({
          firstName,
          lastName,
          email,
          password,
          confirmPassword,
        });

        setSuccess(
          `${response.message} Veuillez consulter votre boîte mail et cliquer sur le lien de confirmation pour activer votre compte. Pensez également à vérifier vos courriers indésirables.`
        );

        setFirstName("");
        setLastName("");
        setPassword("");
        setConfirmPassword("");
    } catch (error) {
      if (error instanceof Error) {
        setError(error.message);
      } else {
        setError("Une erreur est survenue lors de la création du compte.");
      }
    } finally {
      setIsLoading(false);
    }
  }

  async function handleResendVerificationEmail() {
    setError("");
    setResendSuccess("");

    if (!email.trim()) {
      setError("Veuillez renseigner votre adresse e-mail.");
      return;
    }

    setIsResending(true);

    try {
      const response = await resendVerificationEmail(email);
      setResendSuccess(response.message);
    } catch (error) {
      if (error instanceof Error) {
        setError(error.message);
      } else {
        setError("Impossible de renvoyer l'e-mail de vérification.");
      }
    } finally {
      setIsResending(false);
    }
  }

  return (
    <form onSubmit={handleSubmit}>
      <div>
        <label htmlFor="firstName">Prénom</label>
        <input
          id="firstName"
          type="text"
          value={firstName}
          onChange={(event) => setFirstName(event.target.value)}
          autoComplete="given-name"
        />
      </div>

      <div>
        <label htmlFor="lastName">Nom</label>
        <input
          id="lastName"
          type="text"
          value={lastName}
          onChange={(event) => setLastName(event.target.value)}
          autoComplete="family-name"
        />
      </div>

      <div>
        <label htmlFor="email">Adresse email</label>
        <input
          id="email"
          type="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          autoComplete="email"
        />
      </div>

      <div>
        <label htmlFor="password">Mot de passe</label>
        <input
          id="password"
          type="password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          autoComplete="new-password"
        />
      </div>

      <div>
        <label htmlFor="confirmPassword">
          Confirmation du mot de passe
        </label>
        <input
          id="confirmPassword"
          type="password"
          value={confirmPassword}
          onChange={(event) => setConfirmPassword(event.target.value)}
          autoComplete="new-password"
        />
      </div>

      {error && <p className="auth-error">{error}</p>}

      {success && (
        <>
          <p className="auth-success">{success}</p>

          <button
            type="button"
            onClick={handleResendVerificationEmail}
            disabled={isResending}
          >
            {isResending
              ? "Envoi en cours..."
              : "Renvoyer l'e-mail de vérification"}
          </button>

          {resendSuccess && (
            <p className="auth-success">{resendSuccess}</p>
          )}
        </>
      )}

      <button type="submit" disabled={isLoading}>
        {isLoading ? "Création du compte..." : "Créer mon compte"}
      </button>
    </form>
  );
}