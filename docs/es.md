# Powerdot

Disponibilidad de las estaciones de carga rápida Powerdot. Integración en la nube: requiere conexión a internet.

## Instalación

1. En Gladys, abra **Integraciones** y luego la tienda de integraciones externas.
2. Busque **Powerdot** y haga clic en **Instalar**.
3. Espere a que el contenedor se inicie.

## Configuración

Indique la **URL de la API** del servicio de estado de Powerdot y los **identificadores de estaciones** a seguir (separados por comas) y guarde. **Probar la conexión** los comprueba. Se crea un dispositivo por estación: añádalos desde la pestaña Descubrimiento. Cada uno muestra los conectores libres y los conectores en servicio.

**Importante:** al escribir esta integración no se pudo verificar ninguna API pública de Powerdot. El controlador (`src/powerdot.js`) espera que `GET <URL de la API>/stations/<id>` responda JSON con una lista `connectors` cuyos elementos lleven un `status`. Adáptelo si el servicio real difiere.

## Escenas y paneles

- **Disparadores**: _Una estación tiene un conector libre_ y _Una estación está completa_, con filtro opcional por estación; variables: nombre, conectores libres, conectores en servicio.
- **Acción**: _Actualizar las estaciones_, devuelve las estaciones leídas, los conectores libres y los fallos.
- **Widget**: _Estaciones Powerdot_, los conectores libres de cada estación seguida.

## Ayuda

¿Una pregunta o un problema? Pregunte en el [foro de la comunidad Gladys](https://community.gladysassistant.com) o abra un issue en el [repositorio de GitHub](https://github.com/gboulvin/gladys-powerdot/issues).
