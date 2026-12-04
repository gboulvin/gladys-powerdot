# Powerdot

Availability of Powerdot fast charging stations. Cloud integration: it needs an internet connection.

## Installation

1. In Gladys, open **Integrations**, then the external integrations store.
2. Search for **Powerdot** and click **Install**.
3. Wait for the container to start.

## Configuration

Fill in the **API URL** of the Powerdot status service and the **station ids** to follow (comma-separated), then save. Use **Test the connection** to check them. One device per station is created: add them from the Discovery tab. Each exposes the free connectors and the connectors in service.

**Important:** no public Powerdot API could be verified when this integration was written. The driver (`src/powerdot.js`) expects `GET <API URL>/stations/<id>` to answer JSON with a `connectors` list whose items carry a `status`. Adapt it if the real service differs.

## Scenes and dashboards

- **Triggers**: _Station has a free connector_ and _Station is full_, with an optional station filter; variables: station name, free connectors, connectors in service.
- **Action**: _Refresh the stations_, returning the number of stations read, the free connectors and the failures.
- **Widget**: _Powerdot stations_, the free connectors of each followed station.

## Help

A question or a problem? Ask on the [Gladys community forum](https://community.gladysassistant.com) or open an issue on the [GitHub repository](https://github.com/gboulvin/gladys-powerdot/issues).
