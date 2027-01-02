import { useEffect, useRef, useState } from "react"
import { Link } from "react-router-dom"

import { getCategories } from "../../api"
import { getImageUrl } from "../../utils/imageUrl"
import type { ICategory } from "../../@types"

import "./home.css"

export default function Home() {
    const [categories, setCategories] = useState<ICategory[] | null>(null)
    const [isLoading, setIsLoading] = useState(false)
    const [error, setError] = useState<string | null>(null)

    const [columns, setColumns] = useState(1)
    const [visibleRows, setVisibleRows] = useState(3)

    const gridRef = useRef<HTMLUListElement>(null)

    async function loadCategories() {
        setIsLoading(true)
        setError(null)

        try {
            const data = await getCategories()
            setCategories(data)
            setVisibleRows(3)
        } catch (error) {
            setError(
                error instanceof Error
                    ? error.message
                    : "Impossible de récupérer les catégories."
            )
        } finally {
            setIsLoading(false)
        }
    }

    // Détermine le nombre réel de colonnes de la grille CSS.
    useEffect(() => {
        const grid = gridRef.current

        if (!grid) return

        const updateColumns = () => {
            const template = window.getComputedStyle(grid).gridTemplateColumns
            const count = template.trim().split(/\s+/).length

            setColumns(Math.max(1, count))
        }

        const observer = new ResizeObserver(updateColumns)

        observer.observe(grid)
        updateColumns()

        return () => observer.disconnect()
    }, [categories])

    const visibleCategories =
        categories?.slice(0, columns * visibleRows) ?? []

    const hasMore =
        categories !== null &&
        visibleCategories.length < categories.length

    return (
        <main className="home-page">

            <header className="home-page-presentation">
                <h1 className="main-title">
                    Bienvenue chez Gravelya Studio
                </h1>

                <h3 className="low-title">Vos idées, nos créations</h3>

                <p className="default-text">
                    Gravure, impression 3D et sublimation — donnons vie à
                    vos idées avec des créations uniques, personnalisées
                    ou prêtes à offrir.
                </p>

                <h3 className="low-title">✂️ Découpe & Gravure Laser</h3>
                <p className="default-text">
                    Bois, inox, acrylique. Personnalisé ou non.
                </p>

                <h3 className="low-title">🖨️ Impression 3D</h3>
                <p className="default-text">
                    Porte-clés, décorations, plaques de porte.
                    Personnalisé ou non.
                </p>

                <h3 className="low-title">🎨 Sublimation</h3>
                <p className="default-text">
                    Textile, badges, coques, stickers. Personnalisé ou non.
                </p>

                <div className="home-page-actions">
                    <Link to="/produits" className="home-page-button">
                        Découvrir nos créations
                    </Link>

                    <Link to="/contact" className="home-page-button home-page-button-secondary">
                        Une idée sur-mesure ? Contactez-nous
                    </Link>
                </div>
            </header>

            <section className="home-page-categories">
                <h2 className="sub-title">Nos catégories</h2>

                {categories === null && (
                    <>
                        {error && (
                            <p role="alert">{error}</p>
                        )}

                        <button
                            type="button"
                            className="home-page-button"
                            onClick={loadCategories}
                            disabled={isLoading}
                        >
                            {isLoading
                                ? "Chargement..."
                                : error
                                    ? "Réessayer"
                                    : "Découvrir nos catégories"}
                        </button>
                    </>
                )}

                {categories !== null && categories.length === 0 && (
                    <p role="status">
                        Aucune catégorie disponible pour le moment.
                    </p>
                )}

                {categories !== null && categories.length > 0 && (
                    <>
                        <ul ref={gridRef} role="list">
                            {visibleCategories.map((category) => (
                                <li
                                    key={category.id}
                                    className="home-page-category"
                                >
                                    <Link
                                        to={`/produits/categorie/${category.slug}`}
                                    >
                                        <img
                                            src={getImageUrl(category.imageUrl)}
                                            alt={category.name}
                                        />
                                        <h3 className="low-title">
                                            {category.name}
                                        </h3>
                                    </Link>
                                </li>
                            ))}
                        </ul>

                        {hasMore && (
                            <div className="home-page-categories-actions">
                                <button
                                    type="button"
                                    className="home-page-button"
                                    onClick={() =>
                                        setVisibleRows((rows) => rows + 3)
                                    }
                                >
                                    Afficher plus
                                </button>
                            </div>
                        )}
                    </>
                )}

            </section>
        </main>
    )
}