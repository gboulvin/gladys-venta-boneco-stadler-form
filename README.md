# Venta / Boneco / Stadler Form

Humidifiers and air purifiers (cloud).

_Intégration Venta / Boneco / Stadler Form pour Gladys Assistant._

An external integration for [Gladys Assistant](https://gladysassistant.com), built with the official SDK [`@gladysassistant/integration-sdk`](https://github.com/GladysAssistant/integration-sdk-js) (`^0.16.1`), from the [official JavaScript template](https://github.com/GladysAssistant/integration-template-js).

> **Assumed cloud API.** Venta, Boneco and Stadler Form publish no official API documentation. `src/venta.js` implements an assumed JSON/REST contract (`POST /auth/login`, `GET /devices`, `GET /devices/{id}`, `POST /devices/{id}/command`) at a configurable base URL. It is untested against the real cloud: correct that one file (and its fake in `test/venta.test.js`) once the real routes are known. Nothing else depends on it.

## Install

From Gladys: **Integrations** → external integrations store → **Venta / Boneco / Stadler Form** → **Install**.

User documentation: [English](docs/en.md) · [Français](docs/fr.md) · [Deutsch](docs/de.md) · [Español](docs/es.md).

## Develop

```bash
npm install
npm test
npm run lint
npm run format:check
```

Edit in the browser: https://github.dev/gboulvin/gladys-venta-boneco-stadler-form · Open in a codespace: https://codespaces.new/gboulvin/gladys-venta-boneco-stadler-form

The Docker image is published by the **Release** workflow as `ghcr.io/gboulvin/gladys-venta-boneco-stadler-form:1.0.0`. SDK reference: [SDK README](https://github.com/GladysAssistant/integration-sdk-js#readme). Manifest and release process: [template README](https://github.com/GladysAssistant/integration-template-js#readme).

## License

[Apache-2.0](https://www.apache.org/licenses/LICENSE-2.0)
