"""Theme CSS for the Roametry foundation shell."""


def app_css() -> str:
    return """
    <style>
        .stApp {
            background: linear-gradient(180deg, #f7f8fc 0%, #ffffff 45%);
        }

        .roametry-shell {
            max-width: 1024px;
            margin: 0 auto;
            padding: 2rem 1rem 3rem 1rem;
        }

        .roametry-brand {
            letter-spacing: 0.08em;
            font-size: 0.8rem;
            font-weight: 700;
            color: #3b4cc0;
            text-transform: uppercase;
            margin-bottom: 0.6rem;
        }

        .roametry-title {
            font-size: clamp(2rem, 5vw, 3rem);
            margin: 0;
            color: #12162e;
        }

        .roametry-tagline {
            margin-top: 0.75rem;
            color: #2f3659;
            font-size: 1.05rem;
        }

        .roametry-note {
            margin-top: 1.8rem;
            background: #eef1ff;
            border: 1px solid #d5dcff;
            border-radius: 12px;
            padding: 1rem;
            color: #242b4f;
        }

        .roametry-meta {
            margin-top: 1.2rem;
            color: #525c7f;
            font-size: 0.92rem;
        }
    </style>
    """

