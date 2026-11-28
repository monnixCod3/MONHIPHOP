import { Link } from '../lib/router';
import Cover from './Cover';
import Icon from './Icon';
import PlayButton from './PlayButton';
import { useStore } from '../lib/store';
import { fmtNum } from '../lib/format';

export function Verified() {
  return (
    <span className="verified" title="Verified artist" aria-label="Verified artist">
      <Icon name="check" size={11} />
    </span>
  );
}

export function ReleaseCard({ release }) {
  const { artistById, playableRelease } = useStore();
  const artist = artistById(release.artistId);
  return (
    <article className="rcard">
      <div className="rcard-art">
        <Link to={`/release/${release.id}`} aria-label={release.title}>
          <Cover release={release} />
        </Link>
        <PlayButton tracks={playableRelease(release)} label={release.title} className="rcard-play" />
      </div>
      <h3>
        <Link to={`/release/${release.id}`}>{release.title}</Link>
      </h3>
      <p className="muted">
        <Link to={`/artist/${release.artistId}`}>{artist?.name}</Link> · {release.type}
      </p>
    </article>
  );
}

export function ArtistCard({ artist }) {
  const { live } = useStore();
  const n = live.filter((r) => r.artistId === artist.id).length;
  return (
    <Link to={`/artist/${artist.id}`} className="acard">
      <Cover artist={artist} className="acard-av" />
      <b>
        {artist.name}
        {artist.verified && <Verified />}
      </b>
      <span className="muted">{artist.role || 'Artist'}</span>
      <span className="muted small">
        {n} {n === 1 ? 'release' : 'releases'}
      </span>
    </Link>
  );
}

// SoundCloud-style row: cover, title, artist, plays, play button.
export function ReleaseRow({ release, rank }) {
  const { artistById, playableRelease } = useStore();
  const artist = artistById(release.artistId);
  return (
    <div className="srow">
      {rank != null && <span className="srow-rank">{rank}</span>}
      <Link to={`/release/${release.id}`} className="srow-art" aria-label={release.title}>
        <Cover release={release} />
      </Link>
      <div className="srow-main">
        <Link to={`/release/${release.id}`} className="srow-title">
          {release.title}
        </Link>
        <Link to={`/artist/${release.artistId}`} className="muted small">
          {artist?.name}
        </Link>
      </div>
      <span className="muted small srow-plays">
        <Icon name="play" size={11} /> {fmtNum(release.plays)}
      </span>
      <PlayButton tracks={playableRelease(release)} label={release.title} className="play-sm" size={16} />
    </div>
  );
}
