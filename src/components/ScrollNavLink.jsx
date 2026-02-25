import { Link as ScrollLink } from 'react-scroll';

function ScrollNavLink({
  to = '#',
  className = '',
  children,
  onClick,
  duration = 1200,
  offset = -8,
}) {
  const isInternal = typeof to === 'string' && to.startsWith('#') && to.length > 1;

  if (!isInternal) {
    return (
      <a href={to || '#'} className={className} onClick={onClick}>
        {children}
      </a>
    );
  }

  return (
    <ScrollLink
      to={to.slice(1)}
      smooth
      duration={duration}
      offset={offset}
      className={className}
      onClick={onClick}
    >
      {children}
    </ScrollLink>
  );
}

export default ScrollNavLink;
