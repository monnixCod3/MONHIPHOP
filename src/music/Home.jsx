import { Link } from '../lib/router';
import { useStore } from '../lib/store';
import { ArtistCard, ReleaseCard, ReleaseRow } from '../components/Cards';
import PlayButton from '../components/PlayButton';
import Icon from '../components/Icon';

export default function Home() {
  const { live, state, playableRelease } = useStore();
  const top = [...live].sort((a, b) => b.plays - a.plays).slice(0, 6);
  const fresh = [...live].sort((a, b) => b.releaseDate.localeCompare(a.releaseDate)).slice(0, 8);
  const artists = state.artists.filter((a) => live.some((r) => r.artistId === a.id)).slice(0, 8);
  const topTracks = top.flatMap(playableRelease);

  return (
    <>
      <section className="hero" aria-labelledby="hero-h">
        <img className="hero-mark" src="./logo.png" alt="" />
        <div className="wrap hero-copy">
          <p className="kicker kicker-on-red">MONSTATE MUSIC</p>
          <h1 id="hero-h">The next sound is first on MONSTATE</h1>
          <div className="cta">
            <button type="button" className="btn white" onClick={() => document.getElementById('top-releases')?.scrollIntoView({ behavior: 'smooth' })}>
              <Icon name="play" size={16} /> Start listening
            </button>
            <Link to="/distribution" className="btn outline-white">
              Release your music <Icon name="arrow" size={16} />
            </Link>
          </div>
        </div>
      </section>

      <section className="block" id="top-releases">
        <div className="wrap">
          <div className="sec-head">
            <h2>Top releases</h2>
            <PlayButton tracks={topTracks} label="top releases" className="play-sm play-solid" size={16} />
          </div>
          <div className="srows">
            {top.map((r, i) => (
              <ReleaseRow key={r.id} release={r} rank={i + 1} />
            ))}
          </div>
        </div>
      </section>

      <section className="block">
        <div className="wrap">
          <div className="sec-head">
            <h2>New releases</h2>
            <Link to="/browse" className="more">
              View all
            </Link>
          </div>
          <div className="grid releases">
            {fresh.map((r) => (
              <ReleaseCard key={r.id} release={r} />
            ))}
          </div>
        </div>
      </section>

      <section className="block">
        <div className="wrap">
          <div className="sec-head">
            <h2>Artists</h2>
          </div>
          <div className="grid artists">
            {artists.map((a) => (
              <ArtistCard key={a.id} artist={a} />
            ))}
          </div>
        </div>
      </section>

      <section className="block">
        <div className="wrap">
          <div className="band">
            <div>
              <p className="kicker">For artists</p>
              <h2>Your music, your label name, every store.</h2>
              <p className="muted">
                MONSTATE Distribution delivers to YouTube Music, Spotify, Apple Music and more — and your tracks appear here too.
              </p>
            </div>
            <Link to="/distribution" className="btn solid">
              Learn more
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
