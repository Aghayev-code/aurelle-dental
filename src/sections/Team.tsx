import { Picture } from '../components/Picture';
import { team } from '../content/site';
import './Team.css';

export function Team() {
  return (
    <section className="team" aria-labelledby="team-title">
      <div className="container">
        <div className="team-head">
          <h2 id="team-title" data-lines>The people behind the work.</h2>
          <p className="demo">Demonstration profiles. These people do not exist. Each porcelain study holds the place of a portrait.</p>
        </div>
        <ul className="team-list">
          {team.map((m) => (
            <li key={m.name}>
              <div className="frame" data-unveil><Picture src={m.image} width={900} height={1125} widths={[480, 900]} sizes="(max-width: 60rem) 70vw, 30vw" alt={`Portrait placeholder for ${m.name}`} /></div>
              <h3>{m.name}</h3>
              <p className="team-role">{m.role}</p>
              <p className="soft">{m.bio}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
