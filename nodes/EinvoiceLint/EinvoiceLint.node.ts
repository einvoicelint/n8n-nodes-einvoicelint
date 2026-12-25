import type {
  IExecuteFunctions,
  IHttpRequestOptions,
  INodeExecutionData,
  INodeType,
  INodeTypeDescription,
} from 'n8n-workflow';
import { NodeConnectionTypes, NodeOperationError } from 'n8n-workflow';

type LocalizedText = string | { en?: string; de?: string; fr?: string };

interface Finding {
  code: string;
  severity: string;
  title?: LocalizedText;
  fix?: LocalizedText;
  btField?: string | null;
  docsUrl?: string | null;
}

interface ValidationReport {
  valid: boolean;
  status: string;
  format: string;
  filename: string;
  summary: { errors: number; warnings: number };
  findings: Finding[];
}

const pick = (value: LocalizedText | undefined, lang: string): string => {
  if (value && typeof value === 'object') {
    const key = lang === 'de' ? 'de' : lang === 'fr' ? 'fr' : 'en';
    return value[key] || value.en || '';
  }
  return value || '';
};

function absoluteDocs(url: string | null | undefined, baseUrl: string, lang: string): string {
  if (!url || !url.startsWith('/')) return url || '';
  const prefix = url.startsWith('/errors/') && (lang === 'de' || lang === 'fr') ? `/${lang}` : '';
  return `${baseUrl}${prefix}${url}`;
}

export function simplify(report: ValidationReport, lang: string, baseUrl: string) {
  return {
    valid: report.valid,
    status: report.status,
    format: report.format,
    filename: report.filename,
    errors: report.summary.errors,
    warnings: report.summary.warnings,
    findings: report.findings.map((f) => ({
      code: f.code,
      severity: f.severity,
      title: pick(f.title, lang),
      fix: pick(f.fix, lang),
      field: f.btField || null,
      docsUrl: absoluteDocs(f.docsUrl, baseUrl, lang),
    })),
  };
}

async function sendAnonymousValidationRequest(
  helpers: IExecuteFunctions['helpers'],
  request: IHttpRequestOptions,
): Promise<ValidationReport> {
  return (await helpers.httpRequest(request)) as ValidationReport;
}

export class EinvoiceLint implements INodeType {
  description: INodeTypeDescription = {
    displayName: 'EinvoiceLint',
    name: 'einvoiceLint',
    icon: { light: 'file:einvoicelint.svg', dark: 'file:einvoicelint.svg' },
    group: ['transform'],
    version: 1,
    subtitle: '={{$parameter["operation"]}}',
    description: 'Validate XRechnung, ZUGFeRD, Factur-X, Peppol BIS 3 and EN 16931 invoices (XML or PDF/A-3)',
    defaults: { name: 'EinvoiceLint' },
    inputs: [NodeConnectionTypes.Main],
    outputs: [NodeConnectionTypes.Main],
    usableAsTool: true,
    credentials: [{ name: 'einvoiceLintApi', required: false }],
    properties: [
      {
        displayName: 'Operation',
        name: 'operation',
        type: 'options',
        noDataExpression: true,
        options: [
          {
            name: 'Validate',
            value: 'validate',
            description: 'Validate an XRechnung, ZUGFeRD, Factur-X, Peppol BIS 3 or EN 16931 invoice',
            action: 'Validate an e invoice',
          },
        ],
        default: 'validate',
      },
      {
        displayName: 'Input Binary Field',
        name: 'binaryPropertyName',
        type: 'string',
        default: 'data',
        required: true,
        displayOptions: {
          show: {
            operation: ['validate'],
          },
        },
        description: 'Name of the binary property that holds the XML or PDF invoice',
      },
      {
        displayName: 'Language',
        name: 'language',
        type: 'options',
        required: true,
        options: [
          { name: 'English', value: 'en' },
          { name: 'French', value: 'fr' },
          { name: 'German', value: 'de' },
        ],
        default: 'en',
        displayOptions: {
          show: {
            operation: ['validate'],
          },
        },
        description: 'Language of error titles and fixes',
      },
      {
        displayName: 'Simplify',
        name: 'simplify',
        type: 'boolean',
        default: true,
        displayOptions: {
          show: {
            operation: ['validate'],
          },
        },
        description: 'Whether to return a compact result (valid, errors, findings with fix) instead of the full report',
      },
    ],
  };

  async execute(this: IExecuteFunctions): Promise<INodeExecutionData[][]> {
    const items = this.getInputData();
    const results: INodeExecutionData[] = [];
    let credentials: { apiKey?: string; baseUrl?: string } | null = null;
    try {
      credentials = (await this.getCredentials('einvoiceLintApi')) as { apiKey?: string; baseUrl?: string };
    } catch {
      credentials = null;
    }
    const baseUrl = String(credentials?.baseUrl || 'https://einvoicelint.com').replace(/\/+$/, '');

    for (let i = 0; i < items.length; i++) {
      try {
        const property = this.getNodeParameter('binaryPropertyName', i) as string;
        const lang = this.getNodeParameter('language', i) as string;
        const binary = this.helpers.assertBinaryData(i, property);
        const buffer = await this.helpers.getBinaryDataBuffer(i, property);
        const request: IHttpRequestOptions = {
          method: 'POST',
          url: `${baseUrl}/api/v1/validate`,
          headers: { 'User-Agent': 'n8n-nodes-einvoicelint/1.0.1' },
          body: { filename: binary.fileName || 'invoice.xml', contentBase64: buffer.toString('base64') },
          json: true,
        };
        const report = credentials?.apiKey
          ? ((await this.helpers.httpRequestWithAuthentication.call(this, 'einvoiceLintApi', request)) as ValidationReport)
          : await sendAnonymousValidationRequest(this.helpers, request);
        const json = (this.getNodeParameter('simplify', i) as boolean) ? simplify(report, lang, baseUrl) : report;
        results.push({ json: json as unknown as INodeExecutionData['json'], binary: items[i].binary, pairedItem: { item: i } });
      } catch (error) {
        if (this.continueOnFail()) {
          results.push({ json: { error: (error as Error).message }, pairedItem: { item: i } });
          continue;
        }
        throw new NodeOperationError(this.getNode(), error as Error, { itemIndex: i });
      }
    }
    return [results];
  }
}
