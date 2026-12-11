import { Link } from 'react-router';
import { PlusIcon, SearchIcon } from '../../components/icons/icons';
import { COVER, COVER_ACTIONS, COVER_HAND, COVER_TEXT, COVER_TITLE, PAGE, PRIMARY_LINK, SECONDARY_LINK } from './home_page_styles';

export const HomePage = () => (
  <div className={PAGE}>
    <section className={COVER}>
      <p className={COVER_HAND}>your cook&apos;s notebook</p>
      <h1 className={COVER_TITLE}>Every recipe you love, written down for you.</h1>
      <p className={COVER_TEXT}>Paste a link, drop a video or a photo, and Soakaly writes the recipe into your notebook.</p>
      <div className={COVER_ACTIONS}>
        <Link to="/recipes/new" className={PRIMARY_LINK}>
          <PlusIcon className="size-5" />
          New recipe
        </Link>
        <Link to="/search" className={SECONDARY_LINK}>
          <SearchIcon className="size-5" />
          Discover
        </Link>
      </div>
    </section>
  </div>
);
