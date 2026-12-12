# Portfolio Astreinte

Portfolio bilingue (français, anglais) présenté comme une salle de contrôle, avec son déploiement automatisé.

- **Synoptique interactif** : simulation de pannes, de détection et de remédiation.
- **Astreinte** : jeu de tir à la première personne, avec un moteur de lancer de rayons écrit sans bibliothèque.
- **Déploiement** : Ansible, Caddy dans Podman, pare-feu nftables.

## Développer

Node.js 24 est recommandé.

```bash
npm ci
npm run dev     # serveur de développement
npm run build   # site statique dans dist/
```

| Dossier | Contenu |
|---|---|
| `src/content.js` | Textes du portfolio |
| `src/game-content.js` | Textes du jeu |
| `src/scripts/` | Synoptique et moteur du jeu |
| `deploy/` | Playbook Ansible et modèles de configuration |

## Déployer

Sur une Debian 12, après `npm run build` :

```bash
ansible-playbook -i localhost, -c local deploy/playbook.yml
```

Le playbook installe Podman, configure le pare-feu, désactive la connexion SSH de root et démarre le site sur le port 80. **SSH n'est accepté que depuis les réseaux privés** : adaptez `deploy/templates/nftables.conf.j2` avant de l'utiliser sur un serveur distant.

Le conteneur tourne avec un compte sans privilège, en lecture seule. Le HTTPS est assuré par un proxy inverse placé devant le serveur.
