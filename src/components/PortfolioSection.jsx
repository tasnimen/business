import SectionTitle from './SectionTitle.jsx';

function PortfolioSection({ portfolio }) {
  return (
    <section id="portfolio" className="section-block">
      <SectionTitle title={portfolio.title} />
      <div className="portfolio-grid">
        {portfolio.items.map((item) => (
          <article key={item.id} className="portfolio-card">
            <div className="portfolio-image">
              {item.image ? <img src={item.image} alt={item.name} /> : null}
              <a className="portfolio-cta" href={item.link}>{item.buttonLabel}</a>
            </div>
            <h3>{item.name}</h3>
            <p>{item.category}</p>
          </article>
        ))}
      </div>
    </section>
  );
}

export default PortfolioSection;
