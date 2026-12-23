export type Project = {
  slug: string;
  name: string;
  summary: string;
  description: string;
  problem: string;
  solution: string;
  details: string[];
  tags: string[];
  github: string;
  demo?: string;
  note?: string;
  slides: { src: string; label: string }[];
};

export const projects: Project[] = [
  {
    slug: "operix", name: "Operix",
    summary: "Visión artificial para comprender el riesgo operacional.",
    description: "Sistema inteligente para el análisis preventivo de riesgos operacionales, que transforma video en eventos estructurados para revisión humana.",
    problem: "Revisar manualmente largas grabaciones dificulta encontrar interacciones breves entre personas, equipos y zonas de trabajo.",
    solution: "Operix combina detección y seguimiento de objetos con reglas configurables. El sistema organiza los eventos detectados y su evidencia para facilitar una revisión posterior.",
    details: ["Trabajo de título: implementación y pruebas de detección y seguimiento de objetos.", "Análisis de grabaciones y monitoreo de fuentes de video.", "Reglas de proximidad y zonas, con un panel de eventos y evidencia visual."],
    tags: ["Next.js", "TypeScript", "Python", "Django", "PostgreSQL", "OpenCV", "YOLO", "PyTorch", "Docker"],
    github: "https://github.com/DPBascur/Operix",
    note: "Las imágenes muestran el proyecto en ejecución local. Para ejecutarlo se levanta su entorno con Docker; las instrucciones están en el repositorio.",
    slides: [{ src: "/Operix-dashboard.jpg", label: "Centro operativo" }, { src: "/Operix-analisis.jpg", label: "Análisis de video" }, { src: "/Operix-monitoreo.jpg", label: "Monitoreo en tiempo real" }, { src: "/Operix-expediente.jpg", label: "Detalle del evento" }],
  },
  {
    slug: "infracheck", name: "InfraCheck",
    summary: "Una forma de hacer visibles los problemas de la ciudad.",
    description: "Una plataforma para reportar y geolocalizar problemas de infraestructura, con fotos, seguimiento y métricas públicas.",
    problem: "La ciudadanía necesita canales más claros para comunicar problemas de calles, veredas y otros espacios públicos, y consultar sus reportes.",
    solution: "InfraCheck propone una plataforma móvil donde las personas pueden crear reportes geolocalizados con fotografías, descripción y categoría, y explorar las publicaciones.",
    details: ["Desarrollo de autenticación e integración de mapas interactivos.", "Creación de reportes con imagen y ubicación.", "Comunicación con servicios backend y bases de datos."],
    tags: ["React Native", "TypeScript", "Expo", "Django", "PostgreSQL", "PostGIS"],
    github: "https://github.com/Linich14/G3-INFO1173-Infracheck",
    slides: [{ src: "/InfraCheck.png", label: "Pantallas de InfraCheck" }],
  },
  {
    slug: "iot-control-robot", name: "IoT Control Robot",
    summary: "Telemetría y control de robots desde una interfaz web.",
    description: "Control y monitoreo remoto de robots en tiempo real, con paneles de telemetría y gestión de usuarios.",
    problem: "Operar robots a distancia requiere reunir controles, información de telemetría y herramientas de administración en un mismo lugar.",
    solution: "La aplicación reúne paneles de control y monitoreo con gestión de usuarios y robots. La comunicación en tiempo real permite seguir los datos durante la operación.",
    details: ["Paneles de telemetría y control remoto.", "Gestión de usuarios y robots.", "Comunicación en tiempo real mediante WebSocket."],
    tags: ["Next.js", "Tailwind CSS", "WebSocket", "SQLite", "Docker", "Nginx"],
    github: "https://github.com/DPBascur/iot-robot-control", demo: "https://iot.dpbascur.cl",
    slides: [{ src: "/assets/IOT/Dashboard.png", label: "Panel de telemetría" }, { src: "/assets/IOT/Control.png", label: "Control del robot" }, { src: "/assets/IOT/Admin.png", label: "Administración" }, { src: "/assets/IOT/Perfil.png", label: "Perfil de usuario" }, { src: "/assets/IOT/LoginIOT.png", label: "Inicio de sesión" }],
  },
];
