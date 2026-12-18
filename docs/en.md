# Venta / Boneco / Stadler Form

Control your Venta, Boneco and Stadler Form humidifiers and air purifiers from Gladys, through the vendors' cloud.

## Installation

1. In Gladys, open **Integrations**, then the external integrations store.
2. Search for **Venta / Boneco / Stadler Form** and click **Install**.
3. Wait for the container to start: the integration shows up in the list.

## Configuration

Open the **Configuration** tab and enter the e-mail and password of your Venta / Boneco / Stadler Form app account. The API URL and the refresh interval (2 minutes by default) rarely need changing. Use **Test the connection**, then run a device scan: each unit becomes a device.

## Devices

Each unit exposes: power, mode (manual, automatic, sleep), fan speed, humidity, temperature and, for purifiers, PM2.5. Only the cloud is used (no local connection).

## Scenes and dashboards

**Triggers**: water tank empty, filter to replace, device offline. **Actions**: turn a unit on or off, set the mode, refresh the units. **Widget** _Air units_: live humidity, status of each unit and a refresh button.

> Note: the vendors publish no official API; see the repository README for the assumptions made.

## Help

A question or a problem? Ask on the [Gladys community forum](https://community.gladysassistant.com) or open an issue on the [GitHub repository](https://github.com/gboulvin/gladys-venta-boneco-stadler-form/issues).
