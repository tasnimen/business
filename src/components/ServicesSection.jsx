import SectionTitle from './SectionTitle.jsx';

function ServicesSection({ services }) {
  return (
    <section id="services" className="section-block">
      <SectionTitle title={services.title} />
      <div className="services-grid">
        {services.items.map((item) => (
          <article key={item.id} className="service-card">
            <div className="service-icon" aria-hidden="true">{item.icon}</div>
            <div>
              <h3>{item.title}</h3>
              <p>{item.description}</p>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

export default ServicesSection;
