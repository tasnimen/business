import WebsiteNavbar from './WebsiteNavbar.jsx';
import ScrollNavLink from './ScrollNavLink.jsx';

function HeroSection({ hero, siteName, navbar }) {
  return (
    <section className="hero-section">
      <WebsiteNavbar siteName={siteName} navbar={navbar} className="hero-navbar" />

      <div className="hero-grid">
        <div className="hero-content">
          <h1>
            {hero.title} <span>{hero.highlight}</span>
          </h1>
          <div className="hero-divider" />
          <p>{hero.servicesText}</p>
          <div className="hero-actions">
            <ScrollNavLink to={hero.primaryButton.link} className="primary-btn">{hero.primaryButton.label}</ScrollNavLink>
            <ScrollNavLink to={hero.secondaryButton.link} className="ghost-btn">{hero.secondaryButton.label}</ScrollNavLink>
          </div>
        </div>
        <div className="hero-visual" aria-hidden="true">
          <div className="screen main-screen">
            {hero?.visuals?.laptopImage ? <img src={hero.visuals.laptopImage} alt="" /> : null}
          </div>
          <div className="screen side-screen">
            {hero?.visuals?.sideImage ? <img src={hero.visuals.sideImage} alt="" /> : null}
          </div>
          <div className="screen mobile-screen">
            {hero?.visuals?.phoneImage ? <img src={hero.visuals.phoneImage} alt="" /> : null}
          </div>
        </div>
      </div>
    </section>
  );
}

export default HeroSection;
