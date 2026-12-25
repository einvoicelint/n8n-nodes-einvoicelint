# n8n-nodes-einvoicelint

[n8n](https://n8n.io) community node that validates **XRechnung**, **ZUGFeRD 2.6**, **Factur-X 1.10**, **Peppol BIS 3** and **EN 16931** e-invoices (UBL/CII XML and hybrid PDF/A-3) with official KoSIT and Mustang rules plus Layer 3 visual PDF↔XML consistency checks (`BR-HYBRID-18`). Every error comes with a plain-language fix in English, German or French.

## Install

In n8n: **Settings → Community Nodes → Install** → `n8n-nodes-einvoicelint`.

## Use

Put **EinvoiceLint** after any node that outputs the invoice as binary data (Gmail or IMAP attachment, Google Drive, HTTP Request, Read Files). Output with **Simplify** on:

```json
{
  "valid": false,
  "format": "XRechnung",
  "errors": 1,
  "warnings": 0,
  "findings": [
    {
      "code": "BR-DE-15",
      "severity": "error",
      "title": "Missing or invalid Buyer Reference (Leitweg-ID)",
      "fix": "Request the Leitweg-ID or buyer reference from your customer and place it in BT-10.",
      "docsUrl": "https://einvoicelint.com/errors/br-de-15"
    }
  ]
}
```

Typical flows: check incoming supplier invoices before they reach accounting and reply automatically when one is invalid; block contradictory hybrid PDFs (`€595` visible vs. `€714` XML) before dispatch; check your own outgoing XRechnung before sending it to a public-sector portal.

| Parameter | Default | |
|---|---|---|
| Input Binary Field | `data` | Binary property with the XML or PDF |
| Language | English | English, German or French titles and fixes |
| Simplify | on | Compact result; off returns the full report |

## Credentials

Optional. Without an API key the API allows 10 calls per day. A free key (100 validations per month, no card) is available at <https://einvoicelint.com/#pricing>; create an **EinvoiceLint API** credential with it.

## Publishing with Provenance

Tagging a release (`v1.0.1`) runs `.github/workflows/publish.yml` with `npm publish --provenance --access public` (requires `NPM_TOKEN` secret or npm Trusted Publisher).

## Privacy

Files are validated in memory by the EinvoiceLint API and not stored.

## License

MIT
