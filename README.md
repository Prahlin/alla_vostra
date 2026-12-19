# Alla Vostra

Full-stack mobile commerce for a South Florida grazing-board business, released on both the Apple App Store and Google Play.

Alla Vostra combines a React Native and Expo ordering experience with server-owned pricing, delivery validation, multi-provider payments, payment webhooks, and transactional messaging.

## Live product

| Destination | Link |
| --- | --- |
| Apple App Store | [Download Alla Vostra](https://apps.apple.com/us/app/alla-vostra/id6815443745) |
| Google Play | [Download Alla Vostra Grazing Boards](https://play.google.com/store/apps/details?id=com.allavostra.app) |
| Product website | [allavostra.com](https://allavostra.com) |
| Engineering case study | [Alla Vostra on Prahl.dev](https://prahl.dev/projects/alla-vostra/) |

## Product overview

Customers can browse handcrafted grazing boards, manage a cart, provide contact and delivery details, choose an available payment method, and receive an order confirmation. The application supports Miami-Dade and Broward delivery rules and presents platform-appropriate payment options.

Key capabilities include:

- Native iOS and Android applications built from a shared React Native codebase
- Product browsing, cart management, and a gated multi-step checkout flow
- Server-authoritative product pricing, tax, delivery fees, quantities, and service-area validation
- Stripe card payments, Apple Pay, Google Pay, and PayPal integrations where supported
- Stripe webhook verification and PayPal order capture
- Postmark-powered order confirmations and contact-message delivery
- Responsive behavior validated across small and large Android and iOS devices
- EAS Build and Submit workflows for Google Play, TestFlight, and the App Store

## Architecture

```mermaid
flowchart LR
    App[React Native + Expo app]
    Web[Alla Vostra website]
    API[Vercel serverless API]
    Stripe[Stripe + Apple Pay + Google Pay]
    PayPal[PayPal REST API]
    Postmark[Postmark messaging]
    Stores[App Store + Google Play]

    App --> API
    Web --> API
    API --> Stripe
    API --> PayPal
    API --> Postmark
    App --> Stores
```

The mobile client owns presentation and interaction state. The backend reconstructs orders from trusted catalog data, validates fulfillment details, calculates totals, creates payment-provider requests, verifies payment events, and triggers messaging. Payment and messaging credentials remain server-side.

## Technology

### Mobile

- React Native 0.81
- React 19
- Expo 54 and Expo Router 6
- React Native Reanimated
- Stripe React Native SDK
- EAS Build and EAS Submit

### Backend

- Node.js
- Vercel serverless functions
- Stripe PaymentIntents and webhooks
- PayPal REST APIs
- Postmark transactional messaging
- Native Node test runner

### Web

- HTML, CSS, and JavaScript
- Responsive shared layout and component styling
- Vercel-hosted supporting services

## Repository layout

```text
alla_vostra/
├── mob/          React Native and Expo mobile application
├── server/       Payment, order-validation, webhook, and messaging API
├── other/        Public Alla Vostra website
├── docs/         Store, testing, and release documentation
├── screenshots/  App Store, Google Play, and QA captures
└── DEPLOYMENT_LOG.md
```

## Engineering highlights

### Server-owned commerce rules

The mobile client sends order intent rather than trusted prices. The backend validates product identifiers and quantities, reconstructs the order from its catalog, applies delivery fees and tax, and rejects unsupported delivery locations or incomplete fulfillment data.

### Multi-provider payment orchestration

Cards and native wallets use Stripe PaymentIntents, while PayPal uses server-created orders and an approval/capture flow. The app checks platform availability and handles success, cancellation, dismissal, and provider errors without treating an incomplete payment as an order.

### Verified post-payment processing

Stripe webhook signatures are checked against the raw request body before fulfillment messaging occurs. Customer and merchant notifications are sent from the backend so email and payment credentials are never embedded in the app.

### Dual-store release engineering

The project includes Android AAB and iOS IPA release paths, EAS build profiles, physical-device QA, TestFlight validation, native store screenshots, payment-environment checks, and completed review workflows for both stores.

## Local development

### Mobile application

```bash
cd mob
npm install
cp .env.example .env
npm start
```

Populate the public mobile variables in `mob/.env` with development or sandbox values. Native payment methods require an appropriate development or store build; Expo Go is intended for visual and interaction testing only.

Useful commands:

```bash
npm run android
npm run ios
npm run web
npx expo-doctor
```

#### Fresh iPhone Simulator build on the M3

Use Xcode with the standard iOS Simulator runtime, Node.js, and CocoaPods. The iOS 27 SDK requires a UIKit scene at startup. The Expo config plugin declares the scene, starts React Native in its window, and raises older CocoaPods resource bundle targets to the app's existing minimum iOS version. Expo applies these settings when it generates the iOS project. [Apple’s UIKit scene lifecycle guide](https://developer.apple.com/documentation/uikit/transitioning-to-the-uikit-scene-based-life-cycle)

From the `mob` directory of a fresh checkout or a temporary copy with its dependencies installed:

```bash
npx expo prebuild --platform ios
open ios/AllaVostra.xcworkspace
```

In Xcode, select an iPhone simulator and choose **Product → Run**. Start Metro with `npx expo start --dev-client` from the same `mob` directory and connect the development build to the URL shown in Expo. **Browse Grazingboards** is the expected first app screen. Use a temporary copy when you need to regenerate an existing `ios` directory and preserve any manual Xcode changes there.

### Backend

```bash
cd server
npm install
cp .env.example .env
npm test
npm run dev
```

The backend requires development credentials for Stripe, PayPal, and Postmark. Never commit real credentials or private signing material.

### Website

The static website source is under `other/`. Serve that directory with a local static-file server to review it in a browser.

## Validation

The backend test suite covers:

- CORS restrictions and request throttling
- Server-side totals and tax calculation
- Delivery-date and service-area validation
- Required fulfillment information
- Stripe webhook processing
- PayPal purchase metadata
- Customer and merchant email behavior

Run the current backend checks with:

```bash
cd server
npm test
```

## Release status

| Platform | Public version | Build | Status |
| --- | --- | --- | --- |
| iOS | App Store version 1.0 | App binary 1.0.4 (build 4) | Published |
| Android | 1.0.4 | Version code 5 | Published |

Operational build IDs, submission history, environment cautions, and release validation are recorded in [`DEPLOYMENT_LOG.md`](DEPLOYMENT_LOG.md).

## Portfolio context

Alla Vostra is a portfolio case study in full-stack mobile product delivery: interface design, React Native implementation, secure backend boundaries, payment integrations, device QA, store packaging, review remediation, and public release.

Read the detailed case study at [prahl.dev/projects/alla-vostra](https://prahl.dev/projects/alla-vostra/).

## Author

Built by [Martin Prahl](https://prahl.dev/).

This public repository is presented as portfolio source code. No license is granted unless one is added explicitly.
