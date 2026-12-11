import { Link } from 'react-router';
import { HAND, LINK, PAGE, TEXT, TITLE } from './not_found_page_styles';

export const NotFoundPage = () => (
  <div className={PAGE}>
    <p className={HAND}>oops, a missing page</p>
    <h1 className={TITLE}>This page is not in the notebook</h1>
    <p className={TEXT}>The link may be broken, or the recipe is no longer shared with you.</p>
    <Link to="/" className={LINK}>
      Back to my recipes
    </Link>
  </div>
);
