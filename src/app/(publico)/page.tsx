import Image from "next/image";
import Link from "next/link";
import { ArrowDown, ArrowRight, Search } from "lucide-react";

export default function Home() {
  return (
    <>
      <section className="wrap hero" aria-labelledby="hero-title">
        <div className="hero-copy">
          <p className="eyebrow"><span className="bronze-line" /> Portal inmobiliario boliviano</p>
          <h1 id="hero-title">Propiedades<br /> para <em>habitar.</em></h1>
          <p className="hero-description">
            Explora inmuebles en Bolivia y compara sus precios en dólares y bolivianos.
          </p>
          <Link className="button hero-action" href="/propiedades">
            Explorar propiedades <ArrowRight size={18} aria-hidden="true" />
          </Link>
        </div>
        <figure className="hero-photo">
          <Image src="/images/portada.jpg" alt="Fachada de una casa contemporánea al atardecer" fill preload sizes="(max-width: 760px) 100vw, 57vw" />
          <figcaption>Fotografía ilustrativa</figcaption>
        </figure>
      </section>
      <section className="discovery">
        <div className="wrap discovery-inner">
          <div>
            <p className="eyebrow"><ArrowDown size={15} aria-hidden="true" /> Catálogo público</p>
            <h2>Encuentra una propiedad</h2>
          </div>
          <form className="home-search" action="/propiedades">
            <div className="field">
              <label htmlFor="home-search">Título de la propiedad</label>
              <input id="home-search" name="search" type="search" maxLength={160} placeholder="Ej. Departamento con terraza" />
            </div>
            <button className="button" type="submit"><Search size={17} aria-hidden="true" /> Buscar</button>
          </form>
        </div>
      </section>
      <div className="wrap photo-credit">
        Foto de portada de <a href="https://commons.wikimedia.org/wiki/File:Modern-home-dusk_(Creative_Commons).jpg">vcmxnajg1</a> · <a href="https://creativecommons.org/licenses/by/2.0/">CC BY 2.0</a> · encuadre adaptado
      </div>
    </>
  );
}
