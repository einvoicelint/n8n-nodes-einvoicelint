"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.EinvoiceLintApi = void 0;
class EinvoiceLintApi {
    constructor() {
        this.name = 'einvoiceLintApi';
        this.displayName = 'EinvoiceLint API';
        this.icon = { light: 'file:einvoicelint.svg', dark: 'file:einvoicelint.svg' };
        this.documentationUrl = 'https://einvoicelint.com/#api';
        this.properties = [
            {
                displayName: 'API Key',
                name: 'apiKey',
                type: 'string',
                typeOptions: { password: true },
                default: '',
                description: 'Free key with 100 validations per month: https://einvoicelint.com/#pricing',
            },
            {
                displayName: 'Base URL',
                name: 'baseUrl',
                type: 'string',
                default: 'https://einvoicelint.com',
            },
        ];
        this.authenticate = {
            type: 'generic',
            properties: {
                headers: {
                    Authorization: '=Bearer {{$credentials.apiKey}}',
                },
            },
        };
        this.test = {
            request: {
                baseURL: '={{$credentials.baseUrl}}',
                url: '/api/health',
            },
        };
    }
}
exports.EinvoiceLintApi = EinvoiceLintApi;
