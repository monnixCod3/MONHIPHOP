import { Link } from '../lib/router';

export default function Brand({ to = '/', sub }) {
  return (
    <Link to={to} className="brand">
      <img src="./logo.png" alt="" />
      <span>
        MONSTATE
        {sub && <small>{sub}</small>}
      </span>
    </Link>
  );
}
