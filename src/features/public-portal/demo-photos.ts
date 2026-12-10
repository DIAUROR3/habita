const demoPhotos: Record<string, { src: string; alt: string }> = {
  casa: { src: "/images/demo/casa.webp", alt: "Sala de una casa contemporánea" },
  departamento: { src: "/images/demo/departamento.webp", alt: "Interior luminoso de un departamento" },
  terreno: { src: "/images/demo/terreno.webp", alt: "Lote sin construir entre edificios" },
  oficina: { src: "/images/demo/oficina.webp", alt: "Fachada de un edificio de oficinas" },
  "local-comercial": { src: "/images/demo/local.webp", alt: "Escaparate a pie de calle" },
};

export function demoPropertyPhoto(property: {
  id: string; exchangeRateIsIllustrative: boolean; category: { slug: string };
}) {
  // Los identificadores reservados del seed excluyen propiedades reales y registros de QA.
  if (!property.exchangeRateIsIllustrative || !/^10000000-0000-4000-8000-0000000000(?:0[1-9]|10)$/.test(property.id)) return;
  return Object.hasOwn(demoPhotos, property.category.slug) ? demoPhotos[property.category.slug] : undefined;
}
