import { useState, type FormEvent, type ChangeEvent } from "react";
import { sendContactRequest } from "../../api";
import "./contact.css";
import "../../index.css";

export default function Contact() {
    const [form, setForm] = useState({
        name: "",
        email: "",
        subject: "",
        message: "",
    });

    const [picture, setPicture] = useState<File | null>(null);
    const [loading, setLoading] = useState(false);
    const [success, setSuccess] = useState("");
    const [error, setError] = useState("");

    const handleChange = (
        event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
    ) => {
        setForm({
            ...form,
            [event.target.name]: event.target.value,
        });
    };

    const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        setError("");
        setSuccess("");

        const payload = new FormData();
        Object.entries(form).forEach(([key, value]) => {
            payload.append(key, value);
        });

        if (picture) {
            payload.append("picture", picture);
        }

        try {
            setLoading(true);
            const response = await sendContactRequest(payload);
            setSuccess(response.message);
            setForm({
                name: "",
                email: "",
                subject: "",
                message: "",
            });
            setPicture(null);

            const fileInput = document.getElementById(
                "contact-picture"
            ) as HTMLInputElement | null;

            if (fileInput) fileInput.value = "";
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : "Une erreur est survenue lors de l'envoi."
            );
        } finally {
            setLoading(false);
        }
    };

    const handlePictureChange = (
        event: ChangeEvent<HTMLInputElement>
    ) => {
        const file = event.target.files?.[0] || null;
        setPicture(file);
    };

    return (
        <main className="contact-page">
            <h1 className="main-title">CONTACT</h1>

            <section className="contact-section">
                <h2 className="low-title">Parlons de votre projet</h2>
                <p className="default-text">
                    Une idée personnalisée, une question ou une demande particulière ?
                    Envoyez-moi votre message.
                </p>

                <form className="contact-form" onSubmit={handleSubmit}>
                    <label htmlFor="contact-name">Nom</label>
                    <input
                        id="contact-name"
                        name="name"
                        value={form.name}
                        onChange={handleChange}
                        minLength={2}
                        maxLength={100}
                        required
                    />

                    <label htmlFor="contact-email">Adresse e-mail</label>
                    <input
                        id="contact-email"
                        type="email"
                        name="email"
                        value={form.email}
                        onChange={handleChange}
                        maxLength={100}
                        required
                    />

                    <label htmlFor="contact-subject">Sujet</label>
                    <input
                        id="contact-subject"
                        name="subject"
                        value={form.subject}
                        onChange={handleChange}
                        minLength={3}
                        maxLength={150}
                        required
                    />

                    <label htmlFor="contact-message">Votre message</label>
                    <textarea
                        id="contact-message"
                        name="message"
                        value={form.message}
                        onChange={handleChange}
                        minLength={20}
                        maxLength={5000}
                        rows={7}
                        required
                    />

                    <label htmlFor="contact-picture">
                        Photo (facultative — JPG, PNG ou WebP, 5 Mo maximum)
                    </label>
                    <input
                        id="contact-picture"
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        onChange={handlePictureChange}
                    />

                    {error && <p className="contact-error" role="alert">{error}</p>}
                    {success && <p className="contact-success" role="status">{success}</p>}

                    <button type="submit" disabled={loading}>
                        {loading ? "Envoi en cours..." : "Envoyer ma demande"}
                    </button>
                </form>
            </section>
        </main>
    );
}