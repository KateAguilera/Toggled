import { HOW_IT_WORKS } from "@/config/landingContent";

export function LandingHowItWorks() {
  return (
    <section className="lp-section lp-section-light" id="how-it-works">
      <div className="lp-container">
        <h2 className="lp-heading">{HOW_IT_WORKS.heading}</h2>
        <div className="lp-steps">
          {HOW_IT_WORKS.steps.map((step) => (
            <article key={step.title} className="lp-step-card">
              <div className="lp-step-body">
                <h3 className="lp-step-title">{step.title}</h3>
                <p className="lp-step-desc">{step.description}</p>
              </div>
              <div className="lp-step-image-wrap">
                <img
                  src={step.image}
                  alt={step.alt}
                  className="lp-step-image"
                  loading="lazy"
                />
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
