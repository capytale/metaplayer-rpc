# Build CDN de app-agent et mp-agent

Ce paquet (privé, non publié sur npm) construit les versions de
[`@capytale/app-agent`](../app-agent/) et [`@capytale/mp-agent`](../mp-agent/)
distribuées par le CDN de Capytale sous forme de modules ES.

## Pourquoi importer depuis le CDN plutôt que bundler

Une *Application* tierce peut inclure `@capytale/app-agent` dans son propre
bundle. Nous recommandons plutôt de l'**importer depuis le CDN**.

La raison n'est pas le cache : les navigateurs ont tendance à cloisonner
leur cache par origine, et le partage d'un même fichier entre sites n'est
plus garanti.

La vraie raison est la **maintenance**. Quand nous faisons évoluer la couche
RPC (corrections, nouveaux contrats, changements internes du protocole entre
*MetaPlayer* et *Application*), une application qui importe l'agent depuis le
CDN en profite immédiatement. Nous n'avons pas à demander aux développeurs de
chaque application tierce de reconstruire et redéployer leur bundle.

## Versions disponibles

Le CDN ne publie qu'**une version par `major.minor`** : la dernière version
patch de cette branche. Une nouvelle version patch remplace la précédente
sous la même URL.

```
<CDN_URL>/capytale/contracts/<major>.<minor>/app-agent.min.js
<CDN_URL>/capytale/contracts/<major>.<minor>/mp-agent.min.js
```

Il n'est pas possible d'épingler une version patch précise.

Le CDN héberge aussi **comlink**, dont dépendent les deux agents. Contrairement
aux agents, il est publié **au niveau patch** (version exacte, jamais
remplacée) :

```
<CDN_URL>/comlink/<major>.<minor>.<patch>/comlink.min.js
```

Les agents importent la version exacte de comlink avec laquelle ils ont été
construits.

## Engagement de stabilité

Puisque les applications chargent du code que nous mettons à jour sans les
prévenir, l'API publique des agents doit rester **stable** :

- **patch** (`1.0.x`) : corrections et évolutions internes uniquement.
  Aucun changement de l'API exportée ni de son comportement observable.
  Ces versions sont déployées sans intervention des applications.
- **minor** (`1.x`) : ajouts rétrocompatibles (nouvel export, nouveau
  paramètre optionnel). Une application doit changer son URL pour en profiter.
- **major** : changement incompatible. À éviter autant que possible.

L'API exportée aujourd'hui :

| Module      | Exports                   |
| ----------- | ------------------------- |
| `app-agent` | `getSocket`, `transfer`   |
| `mp-agent`  | `getSocket`, `transfer`   |

Toute modification de ces exports ou de leurs signatures relève au minimum
d'une version minor. Les contrats eux-mêmes sont versionnés séparément (voir
le [README principal](../../README.md)) : ajouter une version de contrat ne
casse pas l'API des agents.

### Évolutions prévues

- **Sonde de focus** : l'agent côté application observera le focus dans
  l'iframe et le remontera au *MetaPlayer*, qui aura ainsi une vision du focus
  sur le couple *MetaPlayer* / *Application*. Cette évolution n'implique
  **aucun changement de l'API de `app-agent`** : elle sera livrée en version
  patch, sans action des applications tierces. C'est exactement le cas
  d'usage qui justifie l'import depuis le CDN.

## Utilisation côté application

```js
import { getSocket } from '<CDN_URL>/capytale/contracts/1.0/app-agent.min.js';

const socket = getSocket();
```

Pour le typage TypeScript, installer `@capytale/app-agent` en dépendance de
développement et déclarer le module distant, par exemple :

```ts
// cdn-agent.d.ts
declare module '<CDN_URL>/capytale/contracts/1.0/app-agent.min.js' {
  export * from '@capytale/app-agent';
}
```

Au chargement, l'agent écrit sa version exacte dans la console
(`[app-agent@1.0.14] loaded`), ce qui permet de savoir quelle version patch
tourne réellement.

## Contenu du build

| Fichier                       | Rôle                                         |
| ----------------------------- | -------------------------------------------- |
| `lib/app-agent.js`            | build Vite (non minifié)                     |
| `lib/mp-agent.js`             | build Vite (non minifié)                     |
| `lib/app-agent.min.js`        | point d'entrée à servir, minifié             |
| `lib/mp-agent.min.js`         | point d'entrée à servir, minifié             |
| `lib/chunk-*.min.js`          | code commun aux deux agents (code splitting) |

Les chunks partagés doivent être déployés **avec** les points d'entrée, dans
le même dossier.

Si la variable `CDN_URL` est définie (`.env` ou `.env.local` dans
`capytale/`, cf. `.env.exemple` ; en prod `https://cdn.ac-paris.fr`), `comlink` n'est pas inclus dans le bundle : il est importé
depuis `<CDN_URL>/comlink/<version>/comlink.min.js`.

## Construire

```sh
npm run build   # tsc + vite build, puis minification esbuild
npm run clean   # supprime lib/
```

Les versions embarquées sont celles de `@capytale/app-agent` et
`@capytale/mp-agent` résolues dans `devDependencies`. Pour publier une
nouvelle version sur le CDN, mettre ces dépendances à jour puis reconstruire.
