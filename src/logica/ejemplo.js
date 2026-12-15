// Perfil ficticio para que la aplicación no arranque vacía. Ninguno de estos datos es real.

const ES = {
  nombre: 'Valentina Rojas', titulo: 'Desarrolladora Full Stack', email: 'valentina@example.com', telefono: '+54 9 261 555 0100',
  ubicacion: 'Mendoza, Argentina', web: 'valentina.example.com', linkedin: 'linkedin.com/in/valentina-demo', github: 'github.com/valentina-demo',
  resumen: 'Desarrolladora Full Stack con foco en aplicaciones web mantenibles: React en el frontend, Django y PostgreSQL en el backend. Me gusta escribir pruebas, medir antes de optimizar y dejar documentado cada proyecto para que otra persona pueda continuarlo.',
  experiencia: [
    { puesto: 'Desarrolladora Full Stack', empresa: 'Estudio Cumbre (proyectos para clientes)', desde: '2023', hasta: 'Actualidad', puntos: [
      'Construí un sistema de turnos con Django y React que redujo 40% las llamadas de confirmación de una clínica.',
      'Migré 12 reportes lentos a consultas con índices en PostgreSQL: de 8 s a menos de 1 s por reporte.',
      'Automaticé las pruebas y el despliegue con GitHub Actions; cada cambio se valida en menos de 4 minutos.',
    ] },
    { puesto: 'Desarrolladora Web Junior', empresa: 'Agencia Pampa', desde: '2022', hasta: '2023', puntos: [
      'Desarrollé 9 sitios responsivos con HTML, CSS y JavaScript, con puntaje de accesibilidad superior a 95 en Lighthouse.',
      'Documenté el proceso de entrega y reduje de 3 días a 1 el tiempo de puesta en producción de sitios nuevos.',
    ] },
  ],
  educacion: [{ titulo: 'Tecnicatura en Programación', institucion: 'Instituto Tecnológico de Cuyo', desde: '2020', hasta: '2022', nota: 'Promedio 8,7' }],
  habilidades: [
    { grupo: 'Frontend', items: 'React, JavaScript, HTML, CSS, Vite, Vitest' },
    { grupo: 'Backend y datos', items: 'Python, Django, PostgreSQL, SQL, pruebas con pytest' },
    { grupo: 'Herramientas', items: 'Git, GitHub Actions, Playwright' },
  ],
  proyectos: [
    { nombre: 'Libro mayor', enlace: 'github.com/valentina-demo/libro-mayor', descripcion: 'API de contabilidad por partida doble con idempotencia y concurrencia probada sobre PostgreSQL.' },
    { nombre: 'Panel de métricas', enlace: 'github.com/valentina-demo/panel', descripcion: 'Tablero accesible en React con 30 pruebas automáticas.' },
  ],
  idiomas: [{ idioma: 'Español', nivel: 'Nativo' }, { idioma: 'Inglés', nivel: 'Intermedio (B1)' }],
}

const EN = {
  nombre: 'Valentina Rojas', titulo: 'Full Stack Developer', email: 'valentina@example.com', telefono: '+54 9 261 555 0100',
  ubicacion: 'Mendoza, Argentina', web: 'valentina.example.com', linkedin: 'linkedin.com/in/valentina-demo', github: 'github.com/valentina-demo',
  resumen: 'Full Stack developer focused on maintainable web applications: React on the frontend, Django and PostgreSQL on the backend. I write tests, measure before optimizing, and document every project so someone else can pick it up.',
  experiencia: [
    { puesto: 'Full Stack Developer', empresa: 'Estudio Cumbre (client projects)', desde: '2023', hasta: 'Present', puntos: [
      'Built an appointment system with Django and React that cut confirmation calls by 40% for a clinic.',
      'Moved 12 slow reports to indexed PostgreSQL queries: from 8 s to under 1 s per report.',
      'Automated tests and deployment with GitHub Actions; every change is validated in under 4 minutes.',
    ] },
    { puesto: 'Junior Web Developer', empresa: 'Agencia Pampa', desde: '2022', hasta: '2023', puntos: [
      'Developed 9 responsive sites with HTML, CSS and JavaScript, all above 95 on Lighthouse accessibility.',
      'Documented the delivery process and cut time to production for new sites from 3 days to 1.',
    ] },
  ],
  educacion: [{ titulo: 'Associate Degree in Programming', institucion: 'Instituto Tecnológico de Cuyo', desde: '2020', hasta: '2022', nota: 'GPA 8.7 / 10' }],
  habilidades: [
    { grupo: 'Frontend', items: 'React, JavaScript, HTML, CSS, Vite, Vitest' },
    { grupo: 'Backend and data', items: 'Python, Django, PostgreSQL, SQL, pytest' },
    { grupo: 'Tooling', items: 'Git, GitHub Actions, Playwright' },
  ],
  proyectos: [
    { nombre: 'General ledger', enlace: 'github.com/valentina-demo/libro-mayor', descripcion: 'Double-entry accounting API with idempotency and concurrency tested on PostgreSQL.' },
    { nombre: 'Metrics dashboard', enlace: 'github.com/valentina-demo/panel', descripcion: 'Accessible React dashboard with 30 automated tests.' },
  ],
  idiomas: [{ idioma: 'Spanish', nivel: 'Native' }, { idioma: 'English', nivel: 'Intermediate (B1)' }],
}

const conIds = (lista, prefijo) => lista.map((e, i) => ({ id: `${prefijo}${i + 1}`, ...e }))

export function cvEjemplo(idioma = 'es') {
  const { experiencia, educacion, habilidades, proyectos, idiomas, ...personales } = idioma === 'en' ? EN : ES
  return {
    version: 2,
    idioma: idioma === 'en' ? 'en' : 'es',
    plantilla: 'moderna',
    acento: '#1d4ed8',
    orden: ['resumen', 'experiencia', 'educacion', 'habilidades', 'proyectos', 'idiomas'],
    ocultas: [],
    datos: {
      ...personales,
      experiencia: conIds(experiencia, 'exp'), educacion: conIds(educacion, 'edu'), habilidades: conIds(habilidades, 'hab'),
      proyectos: conIds(proyectos, 'pro'), idiomas: conIds(idiomas, 'idi'),
    },
  }
}
