import type {
  IAuthenticateGeneric,
  ICredentialTestRequest,
  ICredentialType,
  INodeProperties,
  Icon,
} from 'n8n-workflow';

export class EinvoiceLintApi implements ICredentialType {
  name = 'einvoiceLintApi';

  displayName = 'EinvoiceLint API';

  icon: Icon = { light: 'file:einvoicelint.svg', dark: 'file:einvoicelint.svg' };

  documentationUrl = 'https://einvoicelint.com/#api';

  properties: INodeProperties[] = [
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

  authenticate: IAuthenticateGeneric = {
    type: 'generic',
    properties: {
      headers: {
        Authorization: '=Bearer {{$credentials.apiKey}}',
      },
    },
  };

  test: ICredentialTestRequest = {
    request: {
      baseURL: '={{$credentials.baseUrl}}',
      url: '/api/health',
    },
  };
}
