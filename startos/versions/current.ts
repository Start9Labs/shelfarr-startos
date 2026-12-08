import { IMPOSSIBLE, VersionInfo } from '@start9labs/start-sdk'

export const current = VersionInfo.of({
  version: '2026.12.7.1:0',
  releaseNotes: {
    en_US: `Updated Shelfarr to 2026.12.07.1.

- New: FB2 ebooks are accepted
- Fix: torrents containing only archives fail with a clear message, and automatic selection tries the next release
- Fix: duplicate checks recognize books already acquired
- Fix: searches for non-Latin titles and short titles return relevant results
- Fix: Z-Library search keeps working after login and falls back when a mirror is blocked
- Fix: health checks and Audiobookshelf library sync follow their configured intervals

[Full release notes](https://github.com/Pedro-Revez-Silva/shelfarr/releases/tag/v2026.12.07.1)`,
    es_ES: `Shelfarr actualizado a 2026.12.07.1.

- Nuevo: se aceptan libros electrónicos FB2
- Corrección: los torrents que solo contienen archivos comprimidos fallan con un mensaje claro y la selección automática prueba la siguiente versión
- Corrección: la detección de duplicados reconoce los libros ya adquiridos
- Corrección: las búsquedas de títulos no latinos y títulos cortos devuelven resultados relevantes
- Corrección: la búsqueda en Z-Library sigue funcionando tras iniciar sesión y recurre a otro espejo si uno está bloqueado
- Corrección: las comprobaciones de estado y la sincronización de bibliotecas de Audiobookshelf respetan sus intervalos configurados

[Notas completas](https://github.com/Pedro-Revez-Silva/shelfarr/releases/tag/v2026.12.07.1)`,
    de_DE: `Shelfarr auf 2026.12.07.1 aktualisiert.

- Neu: FB2-E-Books werden akzeptiert
- Behoben: Torrents, die nur Archive enthalten, schlagen mit einer klaren Meldung fehl, und die automatische Auswahl versucht das nächste Release
- Behoben: Duplikatprüfungen erkennen bereits erworbene Bücher
- Behoben: Suchen nach nicht-lateinischen und kurzen Titeln liefern passende Ergebnisse
- Behoben: Die Z-Library-Suche funktioniert nach der Anmeldung weiter und weicht bei einem blockierten Mirror aus
- Behoben: Statusprüfungen und die Audiobookshelf-Bibliothekssynchronisierung folgen ihren eingestellten Intervallen

[Vollständige Versionshinweise](https://github.com/Pedro-Revez-Silva/shelfarr/releases/tag/v2026.12.07.1)`,
    pl_PL: `Zaktualizowano Shelfarr do 2026.12.07.1.

- Nowość: akceptowane są ebooki FB2
- Poprawka: torrenty zawierające wyłącznie archiwa kończą się czytelnym komunikatem, a automatyczny wybór próbuje kolejnego wydania
- Poprawka: sprawdzanie duplikatów rozpoznaje już pozyskane książki
- Poprawka: wyszukiwanie tytułów niełacińskich i krótkich tytułów zwraca trafne wyniki
- Poprawka: wyszukiwanie w Z-Library działa po zalogowaniu i przełącza się na inny serwer lustrzany, gdy jeden jest zablokowany
- Poprawka: kontrole stanu i synchronizacja bibliotek Audiobookshelf działają według ustawionych interwałów

[Pełne informacje o wydaniu](https://github.com/Pedro-Revez-Silva/shelfarr/releases/tag/v2026.12.07.1)`,
    fr_FR: `Shelfarr mis à jour vers 2026.12.07.1.

- Nouveau : les ebooks FB2 sont acceptés
- Correction : les torrents ne contenant que des archives échouent avec un message clair, et la sélection automatique essaie la version suivante
- Correction : la détection des doublons reconnaît les livres déjà acquis
- Correction : les recherches de titres non latins et de titres courts renvoient des résultats pertinents
- Correction : la recherche Z-Library continue de fonctionner après connexion et bascule si un miroir est bloqué
- Correction : les contrôles de santé et la synchronisation des bibliothèques Audiobookshelf suivent leurs intervalles configurés

[Notes de version complètes](https://github.com/Pedro-Revez-Silva/shelfarr/releases/tag/v2026.12.07.1)`,
  },
  migrations: {
    up: async ({ effects }) => {},
    down: IMPOSSIBLE,
  },
})
