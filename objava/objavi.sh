#!/bin/zsh
# Objava objava/dist na Azure Static Web Apps (treba az login i swa CLI: npm i -g @azure/static-web-apps-cli)
set -e; cd ${0:a:h}; SWA=${SWA:-swa}
export SWA_CLI_DEPLOYMENT_TOKEN=$(az staticwebapp secrets list -n aeroklub-nova-raca -g aeroklub-nova-raca --query properties.apiKey -o tsv)
${=SWA} deploy "$PWD/dist" --api-location "$PWD/api" --api-language node --api-version 22 --env production --no-use-keychain
