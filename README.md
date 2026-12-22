<div align="center">

<img src="public/junimo.png" width="88" alt="">

# Junimo Assistant

**Plan your crops, remember gifts, find fish, and ask for Stardew Valley advice.**

[**Open Junimo Assistant**](https://junimo-assistant.vercel.app) · [Run locally](docs/local-setup.md) · [Report a problem](https://github.com/SONDERXO/junimo-assistant/issues/new/choose)

</div>

## Plan a day on the farm

| <img src="public/tool-titles/planner.svg" width="24" alt=""> Crop Planner | <img src="public/tool-titles/gift.svg" width="24" alt=""> Gift Tracker | <img src="public/tool-titles/fishing.svg" width="24" alt=""> Fishing Guide |
| :--- | :--- | :--- |
| Compare seeds for your planting day, budget, and available tiles. See how many harvests fit before the season ends. | Check birthdays and gift preferences for 34 villagers. Mark gifts as you give them and see who still has gifts remaining this week. | Search by fish or location. Use **Catchable now** to filter by season, time, weather, and fishing spot. |
| ![Spring seed costs, harvest dates and estimated profit for Green Beans](docs/images/crop-planner.png) | ![Abigail and Alex with loved gifts and weekly checkboxes](docs/images/gift-tracker.png) | ![Fish cards showing locations, seasons, weather and times](docs/images/fishing-guide.png) |

**Try it on Spring 1.** Enter 500g and your free tiles in Crop Planner. Check the birthday list before heading into town, then use Fishing Guide to pick a spot for the evening.

## Ask Junimo

Start with a question and add details as you go. Junimo uses recent messages in the same conversation to understand follow-ups.

> How do I start farming?<br>
> What if I only have 500g in Spring?

Pin a useful chat, give it a name, or group it with other plans for your farm. You can stop a reply and retry it. Chat is still in development and can make mistakes, especially with mods or different game versions.

## Make it yours

Choose from six palettes and eight Junimo colors. Preview a combination before saving it, or reset to the original look.

<details>
<summary>See the mobile home screen and customization controls</summary>

<p align="center">
  <img src="docs/images/home.png" height="385" alt="Junimo greeting and shortcuts to the three tools">
  <img src="docs/images/customization.png" height="385" alt="Palette and Junimo color controls with a live preview">
</p>

</details>

## Play online or run locally

- **[Web app](https://junimo-assistant.vercel.app)** · Open it on desktop or mobile. Vercel hosts the site. Groq may process recent messages and selected game notes for AI replies.
- **[Windows setup](docs/local-setup.md)** · Run the app with Ollama on your computer. No hosted model key is needed.
- **[Privacy](https://junimo-assistant.vercel.app/privacy)** · Chats and preferences stay in the browser where you saved them. Learn what gets sent when you ask a question and how to clear your data.

## Project resources

[Contributing and tests](CONTRIBUTING.md) · [Deployment](docs/deployment.md) · [Wiki snapshot](data/README.md) · [Suggest a feature](https://github.com/SONDERXO/junimo-assistant/issues/new?template=feature_request.md)

Junimo Assistant is an unofficial, noncommercial fan project. Stardew Valley and its artwork belong to ConcernedApe. See the [crop](public/crops/credits.txt), [gift](public/gifts/credits.txt), and [fish](public/fish/credits.txt) credits and the [fish data license](public/fish/stardew-valley-data-LICENSE.txt).

The adapted [Stardew Valley Wiki dataset](data/README.md) is credited to the wiki contributors and shared under [CC BY-NC-SA 3.0](https://creativecommons.org/licenses/by-nc-sa/3.0/).
