
import {
    NodeConnectionTypes,
    NodeOperationError,
} from 'n8n-workflow';

import type {
    IExecuteFunctions,
    INodeExecutionData,
    INodeType,
    INodeTypeDescription,
    IHttpRequestOptions,
} from 'n8n-workflow';

interface GeminiResponse {
    candidates?: Array<{
        finishReason?: string;
        content?: {
            parts?: Array<{
                text?: string;
                thought?: boolean;
            }>;
        };
    }>;
}

export class SheetsAi implements INodeType {
    description: INodeTypeDescription = {
        displayName: 'Sheets AI',
        name: 'sheetsAi',
        icon: { light: 'file:sheetsai.svg', dark: 'file:sheetsai.dark.svg' },
        group: ['transform'],
        version: 1,
        subtitle: 'Generate AI Response',
        usableAsTool: true,
        description: 'Generate AI responses using Gemini API',

        defaults: {
            name: 'Sheets AI',
        },

        inputs: [NodeConnectionTypes.Main],
        outputs: [NodeConnectionTypes.Main],

        credentials: [
            {
                name: 'sheetsAiApi',
                required: true,
            },
        ],

        properties: [
            {
                displayName: 'Operation',
                name: 'operation',
                type: 'options',
                noDataExpression: true,
                options: [
                    {
                        name: 'Generate AI Response',
                        value: 'generateResponse',
                        action: 'Generate AI response',
                    },
                ],
                default: 'generateResponse',
            },
            {
                displayName: 'Prompt',
                name: 'prompt',
                type: 'string',
                typeOptions: {
                    rows: 4,
                },
                default: '',
                required: true,
                description: 'The prompt to send to Gemini',
            },
            {
                displayName: 'Model',
                name: 'model',
                type: 'string',
                default: 'gemini-3.5-flash-lite',
                required: true,
                description: 'Gemini model ID available to your API account',
            },
        ],
    };

    async execute(
        this: IExecuteFunctions,
    ): Promise<INodeExecutionData[][]> {
        const items = this.getInputData();
        const results: INodeExecutionData[] = [];

        for (let i = 0; i < items.length; i++) {
            let failureMessage = 'Gemini request failed. Check credentials, model and quota.';

            try {
                const prompt = (
                    this.getNodeParameter('prompt', i) as string
                ).trim();

                const model = (
                    this.getNodeParameter('model', i) as string
                ).trim().replace(/^models\//, '');

                if (!prompt) {
                    failureMessage = 'Prompt cannot be empty';
                    throw new NodeOperationError(this.getNode(), failureMessage, { itemIndex: i });
                }

                if (!/^[a-zA-Z0-9._-]+$/.test(model)) {
                    failureMessage = 'Invalid Gemini model ID';
                    throw new NodeOperationError(this.getNode(), failureMessage, { itemIndex: i });
                }

                const options: IHttpRequestOptions = {
                    method: 'POST',

                    url:
                        'https://generativelanguage.googleapis.com' +
                        `/v1beta/models/${model}:generateContent`,

                    headers: {
                        'Content-Type': 'application/json',
                    },

                    body: {
                        contents: [
                            {
                                role: 'user',
                                parts: [
                                    {
                                        text: prompt,
                                    },
                                ],
                            },
                        ],
                    },

                    json: true,
                    timeout: 60000,
                };

                const response = await this.helpers
                    .httpRequestWithAuthentication.call(
                        this,
                        'sheetsAiApi',
                        options,
                    ) as GeminiResponse;

                const candidate = response.candidates?.[0];

                const answer = candidate?.content?.parts
                    ?.filter((part) => !part.thought)
                    .map((part) => part.text ?? '')
                    .join('')
                    .trim();

                if (!answer || candidate?.finishReason !== 'STOP') {
                    failureMessage = 'Gemini returned no complete text response';
                    throw new NodeOperationError(this.getNode(), failureMessage, { itemIndex: i });
                }

                results.push({
                    json: {
                        ...items[i].json,
                        Prompt: prompt,
                        'AI Response': answer,
                        Status: 'Completed',
                    },
                    pairedItem: {
                        item: i,
                    },
                });

            } catch (error) {
                const httpError = error as {
                    statusCode?: number;
                    response?: {
                        status?: number;
                    };
                };

                const status =
                    httpError.statusCode ??
                    httpError.response?.status;

                if (status === 429) {
                    failureMessage = 'Gemini API rate limit exceeded';
                } else if (status === 401 || status === 403) {
                    failureMessage = 'Gemini authentication or permission failed';
                } else if (status === 404) {
                    failureMessage = 'Gemini model not found or unavailable';
                }

                if (this.continueOnFail()) {
                    results.push({
                        json: {
                            ...items[i].json,
                            'AI Response': '',
                            Status: 'Failed',
                            Error: failureMessage,
                        },
                        pairedItem: {
                            item: i,
                        },
                    });

                    continue;
                }

                throw new NodeOperationError(
                    this.getNode(),
                    failureMessage,
                    { itemIndex: i },
                );
            }
        }

        return [results];
    }
}
