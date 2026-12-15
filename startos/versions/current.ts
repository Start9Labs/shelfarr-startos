import { IMPOSSIBLE, VersionInfo } from '@start9labs/start-sdk'

export const current = VersionInfo.of({
  version: '2026.12.14.1:0',
  releaseNotes: {
    en_US:
      'Updated Shelfarr to 2026.12.14.1. Automatic selection no longer picks spin-off releases whose titles extend the requested book, and brief failures fetching a torrent for qBittorrent are retried instead of failing the download. Full notes: https://github.com/Pedro-Revez-Silva/shelfarr/releases/tag/v2026.12.14.1',
    es_ES:
      'Shelfarr actualizado a 2026.12.14.1. La selección automática ya no elige publicaciones derivadas cuyo título amplía el del libro solicitado, y los fallos breves al obtener un torrent para qBittorrent se reintentan en lugar de hacer fallar la descarga. Notas completas: https://github.com/Pedro-Revez-Silva/shelfarr/releases/tag/v2026.12.14.1',
    de_DE:
      'Shelfarr auf 2026.12.14.1 aktualisiert. Die automatische Auswahl wählt keine abgeleiteten Veröffentlichungen mehr, deren Titel den des angefragten Buches erweitert, und kurze Fehler beim Abrufen eines Torrents für qBittorrent werden erneut versucht, statt den Download fehlschlagen zu lassen. Vollständige Hinweise: https://github.com/Pedro-Revez-Silva/shelfarr/releases/tag/v2026.12.14.1',
    pl_PL:
      'Zaktualizowano Shelfarr do 2026.12.14.1. Automatyczny wybór nie wybiera już wydań pochodnych, których tytuł rozszerza tytuł żądanej książki, a krótkie błędy pobierania torrenta dla qBittorrent są ponawiane zamiast przerywać pobieranie. Pełne informacje: https://github.com/Pedro-Revez-Silva/shelfarr/releases/tag/v2026.12.14.1',
    fr_FR:
      'Shelfarr mis à jour vers 2026.12.14.1. La sélection automatique ne choisit plus les publications dérivées dont le titre prolonge celui du livre demandé, et les brèves erreurs de récupération d’un torrent pour qBittorrent sont réessayées au lieu de faire échouer le téléchargement. Notes complètes : https://github.com/Pedro-Revez-Silva/shelfarr/releases/tag/v2026.12.14.1',
  },
  migrations: {
    up: async () => {},
    down: IMPOSSIBLE,
  },
})
