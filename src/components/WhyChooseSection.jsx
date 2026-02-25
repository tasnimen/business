import SectionTitle from './SectionTitle.jsx';

function WhyChooseSection({ whyChoose }) {
  return (
    <section id="why" className="section-block why-section">
      <SectionTitle title={whyChoose.title} />
      <div className="why-layout">
        {whyChoose.image ? (
          <img className="why-image" src={whyChoose.image} alt="Why choose us" />
        ) : (
          <div className="why-art" />
        )}
        <div>
          <p>{whyChoose.intro}</p>
          <ul>
            {whyChoose.points.map((point) => (
              <li key={point}>{point}</li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

export default WhyChooseSection;
