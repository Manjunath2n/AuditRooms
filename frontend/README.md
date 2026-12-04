# AuditRooms Frontend

Horror-themed automated website auditing interface built with Next.js 14, React, TypeScript, Tailwind CSS, and Three.js.

## Features

-  Dark horror-themed UI with blood-red accents
-  Real-time website auditing (security, accessibility, performance, broken links)
-  Detailed exorcism reports with code fixes
-  Preset audit scenarios (Clean Sanctuary, Cursed Mansion)
-  Copy-to-clipboard code snippets
-  Print-friendly report layout
-  Built with Next.js 14 App Router for optimal performance

## Getting Started

### Prerequisites

- Node.js 18+ 
- Backend server running on `http://localhost:8000`

### Installation

```bash
# Install dependencies
npm install

# Run development server
npm run dev

# Build for production
npm run build

# Start production server
npm start
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## Project Structure

```
frontend/
├── src/
│   ├── app/
│   │   ├── layout.tsx          # Root layout with metadata
│   │   ├── page.tsx            # Landing page with URL input
│   │   └── globals.css         # Global styles and horror theme
│   ├── components/
│   │   └── ExorcismReport.tsx  # Audit results report component
│   └── types/
│       └── dungeon.ts          # TypeScript types matching backend schema
├── public/                     # Static assets
├── package.json                # Dependencies
├── tsconfig.json               # TypeScript config
├── next.config.mjs             # Next.js config
├── tailwind.config.ts          # Tailwind CSS config
└── postcss.config.mjs          # PostCSS config
```

## Usage

1. Enter a URL in the input field or choose a preset
2. Click "Start Audit" to scan the website
3. Wait for the backend to analyze security, accessibility, performance, and links
4. Review the Exorcism Report with detailed findings
5. Copy code fixes and implement them
6. Print or save the report for documentation

## API Integration

The frontend communicates with the FastAPI backend at `http://localhost:8000/api/audit`:

**Request:**
```json
{
  "url": "https://example.com"
}
```

**Response:**
```json
{
  "dungeon_blueprint": {
    "audit_url": "https://example.com",
    "timestamp": "2024-01-01T00:00:00",
    "rooms": [ /* 4 audit category results */ ],
    "overall_statistics": { /* summary */ }
  }
}
```

## Customization

### Theme Colors

Edit `tailwind.config.ts` to customize the horror theme:

- `blood.*` - Red accent colors
- `dungeon.*` - Dark background colors

### Preset URLs

Edit `frontend/src/app/page.tsx` to add more presets:

```typescript
const PRESET_URLS = {
  custom: {
    label: 'Your Label',
    url: 'https://your-url.com',
    description: 'Your description',
  },
};
```

## Technologies

- **Next.js 14** - React framework with App Router
- **TypeScript** - Type safety
- **Tailwind CSS** - Utility-first styling
- **Lucide React** - Horror-themed icons
- **Three.js** - 3D graphics (ready for future dungeon visualization)

## License

Part of the AuditRooms project for Kiroween 2026.
