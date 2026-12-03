
import type {
    IAuthenticateGeneric,
    ICredentialTestRequest,
    ICredentialType,
    INodeProperties,
} from 'n8n-workflow';

export class SheetsAiApi implements ICredentialType {
    name = 'sheetsAiApi';

    displayName = 'Sheets AI API';

    icon = {
        light: 'file:sheetsai.svg',
        dark: 'file:sheetsai.dark.svg',
    } as const;

    documentationUrl = 'https://ai.google.dev/gemini-api/docs/api-key';

    properties: INodeProperties[] = [
        {
            displayName: 'API Key',
            name: 'apiKey',
            type: 'string',
            typeOptions: {
                password: true,
            },
            default: '',
            required: true,
            description: 'Your Google Gemini API key',
        },
    ];

    authenticate: IAuthenticateGeneric = {
        type: 'generic',
        properties: {
            headers: {
                'x-goog-api-key': '={{$credentials.apiKey}}',
            },
        },
    };

    test: ICredentialTestRequest = {
        request: {
            baseURL: 'https://generativelanguage.googleapis.com',
            url: '/v1beta/models',
            method: 'GET',
        },
    };
}
