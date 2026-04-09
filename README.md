# Experiencia 3D Interactiva

Este proyecto es una experiencia 3D interactiva desarrollada con **Three.js**, **GSAP**, y **GLSL shaders**. La aplicación simula un viaje cinematográfico por el universo, con efectos visuales y sonoros inmersivos.

## Características

- **Viaje Cinematográfico:**
  - Fase de encendido con vibración de cámara y estrellas warp.
  - Hiperespacio con líneas de velocidad y nubes de nebulosa.
  - Desaceleración con aparición de galaxia.
  - Exploración interactiva con controles táctiles y de mouse.

- **Visuales Avanzados:**
  - Estrellas warp, nubes de nebulosa, partículas de polvo cósmico.
  - Galaxia procedural con brazos espirales y colores dinámicos.
  - Viñeta y líneas de velocidad CSS durante el viaje.

- **Audio Procedural:**
  - Rumble de motores, sonidos de hiperespacio y pads ambientales.
  - Shimmer y viento cósmico sincronizados con las fases del viaje.

- **Interfaz de Usuario:**
  - Controles de brillo, velocidad, tamaño de partículas, colores.
  - Diseño responsive con Glassmorphism.

## Tecnologías Utilizadas

- **Three.js:** Renderizado 3D.
- **GSAP:** Animaciones avanzadas.
- **GLSL Shaders:** Efectos visuales personalizados.
- **Web Audio API:** Audio procedural.
- **CSS:** Glassmorphism, diseño responsive.

## Instalación

1. Clona este repositorio:
   ```bash
   git clone https://github.com/MaicolMendoza12/Experiencia-3D-Interactiva.git
   ```

2. Navega al directorio del proyecto:
   ```bash
   cd Experiencia-3D-Interactiva
   ```

3. Inicia un servidor local:
   ```bash
   python -m http.server 8888
   ```

4. Abre tu navegador en `http://localhost:8888`.

## Estructura del Proyecto

```
Experiencia-3D-Interactiva/
├── css/
│   └── styles.css          # Estilos CSS (Glassmorphism, responsive)
├── js/
│   ├── shaders.js          # Shaders GLSL (warp, nebulosa, polvo, galaxia)
│   ├── galaxy.js           # Motor 3D (Three.js, secuencia cinematográfica)
│   ├── main.js             # Orquestador principal (audio, UI, viaje)
│   └── ui.js               # Controlador de interfaz de usuario
├── lib/
│   ├── three.min.js        # Biblioteca Three.js
│   └── gsap.min.js         # Biblioteca GSAP
├── index.html              # Estructura principal de la aplicación
└── README.md               # Documentación del proyecto
```

## Créditos

Desarrollado por **Maicol Mendoza**.

## Licencia

Este proyecto está licenciado bajo la [MIT License](LICENSE).