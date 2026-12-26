# CSS de la aplicación

`app.css` es la entrada única de estilos y conserva el orden de cascada que tenía la hoja integrada.

- `base.css`: estilos fundacionales y componentes originales.
- `responsive.css`: reglas responsive de la primera capa.
- `refinements-v2.css`, `refinements-v3.css`: ajustes visuales añadidos en esas iteraciones.
- `final-overrides.css`: ajustes de layout, pagos, movimiento reducido y perfil añadidos al final.

Los overrides históricos se mantienen en su orden para preservar la apariencia. La consolidación de selectores repetidos debe acompañarse de comparación visual en web, móvil y Electron.
