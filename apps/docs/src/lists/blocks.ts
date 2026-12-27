// Written by `npm run sync` from the pieces' own files. Don't edit it.

import type { ComponentType } from "react";

/** The component of each block. */
export const blocks = {
  "ai-chat": () =>
    import("../blocks/ai-chat/ai-chat.tsx").then((file) => ({ default: file.AiChat })),
  "ai-documents": () =>
    import("../blocks/ai-documents/ai-documents.tsx").then((file) => ({
      default: file.AiDocuments,
    })),
  "ai-projects": () =>
    import("../blocks/ai-projects/ai-projects.tsx").then((file) => ({ default: file.AiProjects })),
  "ai-start": () =>
    import("../blocks/ai-start/ai-start.tsx").then((file) => ({ default: file.AiStart })),
  "alert-inbox": () =>
    import("../blocks/alert-inbox/alert-inbox.tsx").then((file) => ({ default: file.AlertInbox })),
  "analytics-dashboard": () =>
    import("../blocks/analytics-dashboard/analytics-dashboard.tsx").then((file) => ({
      default: file.AnalyticsDashboard,
    })),
  "announcement-line": () =>
    import("../blocks/announcement-line/announcement-line.tsx").then((file) => ({
      default: file.AnnouncementLine,
    })),
  "api-reference-page": () =>
    import("../blocks/api-reference-page/api-reference-page.tsx").then((file) => ({
      default: file.ApiReferencePage,
    })),
  "approval-queue": () =>
    import("../blocks/approval-queue/approval-queue.tsx").then((file) => ({
      default: file.ApprovalQueue,
    })),
  "article-author": () =>
    import("../blocks/article-author/article-author.tsx").then((file) => ({
      default: file.ArticleAuthor,
    })),
  "article-end": () =>
    import("../blocks/article-end/article-end.tsx").then((file) => ({ default: file.ArticleEnd })),
  "article-header": () =>
    import("../blocks/article-header/article-header.tsx").then((file) => ({
      default: file.ArticleHeader,
    })),
  "article-page": () =>
    import("../blocks/article-page/article-page.tsx").then((file) => ({
      default: file.ArticlePage,
    })),
  "article-related": () =>
    import("../blocks/article-related/article-related.tsx").then((file) => ({
      default: file.ArticleRelated,
    })),
  "bento-gallery": () =>
    import("../blocks/bento-gallery/bento-gallery.tsx").then((file) => ({
      default: file.BentoGallery,
    })),
  "bento-local": () =>
    import("../blocks/bento-local/bento-local.tsx").then((file) => ({ default: file.BentoLocal })),
  "blog-archive": () =>
    import("../blocks/blog-archive/blog-archive.tsx").then((file) => ({
      default: file.BlogArchive,
    })),
  "blog-author": () =>
    import("../blocks/blog-author/blog-author.tsx").then((file) => ({ default: file.BlogAuthor })),
  "blog-list": () =>
    import("../blocks/blog-list/blog-list.tsx").then((file) => ({ default: file.BlogList })),
  "blog-magazine": () =>
    import("../blocks/blog-magazine/blog-magazine.tsx").then((file) => ({
      default: file.BlogMagazine,
    })),
  "blog-topic": () =>
    import("../blocks/blog-topic/blog-topic.tsx").then((file) => ({ default: file.BlogTopic })),
  "bulk-change": () =>
    import("../blocks/bulk-change/bulk-change.tsx").then((file) => ({ default: file.BulkChange })),
  "cart-drawer": () =>
    import("../blocks/cart-drawer/cart-drawer.tsx").then((file) => ({ default: file.CartDrawer })),
  "cart-page": () =>
    import("../blocks/cart-page/cart-page.tsx").then((file) => ({ default: file.CartPage })),
  "case-study": () =>
    import("../blocks/case-study/case-study.tsx").then((file) => ({ default: file.CaseStudy })),
  "category-tiles": () =>
    import("../blocks/category-tiles/category-tiles.tsx").then((file) => ({
      default: file.CategoryTiles,
    })),
  "changelog-page": () =>
    import("../blocks/changelog-page/changelog-page.tsx").then((file) => ({
      default: file.ChangelogPage,
    })),
  "check-inbox": () =>
    import("../blocks/check-inbox/check-inbox.tsx").then((file) => ({ default: file.CheckInbox })),
  "checkout-steps": () =>
    import("../blocks/checkout-steps/checkout-steps.tsx").then((file) => ({
      default: file.CheckoutSteps,
    })),
  "contact-booking": () =>
    import("../blocks/contact-booking/contact-booking.tsx").then((file) => ({
      default: file.ContactBooking,
    })),
  "contact-map": () =>
    import("../blocks/contact-map/contact-map.tsx").then((file) => ({ default: file.ContactMap })),
  "contact-project": () =>
    import("../blocks/contact-project/contact-project.tsx").then((file) => ({
      default: file.ContactProject,
    })),
  "contact-split": () =>
    import("../blocks/contact-split/contact-split.tsx").then((file) => ({
      default: file.ContactSplit,
    })),
  "cta-bar": () =>
    import("../blocks/cta-bar/cta-bar.tsx").then((file) => ({ default: file.CtaBar })),
  "cta-centered": () =>
    import("../blocks/cta-centered/cta-centered.tsx").then((file) => ({
      default: file.CtaCentered,
    })),
  "cta-light": () =>
    import("../blocks/cta-light/cta-light.tsx").then((file) => ({ default: file.CtaLight })),
  "cv-page": () =>
    import("../blocks/cv-page/cv-page.tsx").then((file) => ({ default: file.CvPage })),
  "dashboard-filter-bar": () =>
    import("../blocks/dashboard-filter-bar/dashboard-filter-bar.tsx").then((file) => ({
      default: file.DashboardFilterBar,
    })),
  "dashboard-start": () =>
    import("../blocks/dashboard-start/dashboard-start.tsx").then((file) => ({
      default: file.DashboardStart,
    })),
  "deals-board": () =>
    import("../blocks/deals-board/deals-board.tsx").then((file) => ({ default: file.DealsBoard })),
  "delivery-returns": () =>
    import("../blocks/delivery-returns/delivery-returns.tsx").then((file) => ({
      default: file.DeliveryReturns,
    })),
  "docs-home-page": () =>
    import("../blocks/docs-home-page/docs-home-page.tsx").then((file) => ({
      default: file.DocsHomePage,
    })),
  "docs-page": () =>
    import("../blocks/docs-page/docs-page.tsx").then((file) => ({ default: file.DocsPage })),
  "email-confirm": () =>
    import("../blocks/email-confirm/email-confirm.tsx").then((file) => ({
      default: file.EmailConfirm,
    })),
  "email-digest": () =>
    import("../blocks/email-digest/email-digest.tsx").then((file) => ({
      default: file.EmailDigest,
    })),
  "events-page": () =>
    import("../blocks/events-page/events-page.tsx").then((file) => ({ default: file.EventsPage })),
  "export-dialog": () =>
    import("../blocks/export-dialog/export-dialog.tsx").then((file) => ({
      default: file.ExportDialog,
    })),
  "features-grid": () =>
    import("../blocks/features-grid/features-grid.tsx").then((file) => ({
      default: file.FeaturesGrid,
    })),
  "features-projects": () =>
    import("../blocks/features-projects/features-projects.tsx").then((file) => ({
      default: file.FeaturesProjects,
    })),
  "features-rows": () =>
    import("../blocks/features-rows/features-rows.tsx").then((file) => ({
      default: file.FeaturesRows,
    })),
  "features-services": () =>
    import("../blocks/features-services/features-services.tsx").then((file) => ({
      default: file.FeaturesServices,
    })),
  "features-split": () =>
    import("../blocks/features-split/features-split.tsx").then((file) => ({
      default: file.FeaturesSplit,
    })),
  "features-strip": () =>
    import("../blocks/features-strip/features-strip.tsx").then((file) => ({
      default: file.FeaturesStrip,
    })),
  "features-tabs": () =>
    import("../blocks/features-tabs/features-tabs.tsx").then((file) => ({
      default: file.FeaturesTabs,
    })),
  "figures-row": () =>
    import("../blocks/figures-row/figures-row.tsx").then((file) => ({ default: file.FiguresRow })),
  "food-checkout": () =>
    import("../blocks/food-checkout/food-checkout.tsx").then((file) => ({
      default: file.FoodCheckout,
    })),
  "food-item": () =>
    import("../blocks/food-item/food-item.tsx").then((file) => ({ default: file.FoodItem })),
  "food-menu": () =>
    import("../blocks/food-menu/food-menu.tsx").then((file) => ({ default: file.FoodMenu })),
  "food-order-tracking": () =>
    import("../blocks/food-order-tracking/food-order-tracking.tsx").then((file) => ({
      default: file.FoodOrderTracking,
    })),
  "forgot-password": () =>
    import("../blocks/forgot-password/forgot-password.tsx").then((file) => ({
      default: file.ForgotPassword,
    })),
  "form-create": () =>
    import("../blocks/form-create/form-create.tsx").then((file) => ({ default: file.FormCreate })),
  "form-drawer": () =>
    import("../blocks/form-drawer/form-drawer.tsx").then((file) => ({ default: file.FormDrawer })),
  "hero-picture-full": () =>
    import("../blocks/hero-picture-full/hero-picture-full.tsx").then((file) => ({
      default: file.HeroPictureFull,
    })),
  "hero-portfolio": () =>
    import("../blocks/hero-portfolio/hero-portfolio.tsx").then((file) => ({
      default: file.HeroPortfolio,
    })),
  "hero-screen-below": () =>
    import("../blocks/hero-screen-below/hero-screen-below.tsx").then((file) => ({
      default: file.HeroScreenBelow,
    })),
  "hero-statement": () =>
    import("../blocks/hero-statement/hero-statement.tsx").then((file) => ({
      default: file.HeroStatement,
    })),
  "invite-accept": () =>
    import("../blocks/invite-accept/invite-accept.tsx").then((file) => ({
      default: file.InviteAccept,
    })),
  "invite-team": () =>
    import("../blocks/invite-team/invite-team.tsx").then((file) => ({ default: file.InviteTeam })),
  "job-page": () =>
    import("../blocks/job-page/job-page.tsx").then((file) => ({ default: file.JobPage })),
  "legal-page": () =>
    import("../blocks/legal-page/legal-page.tsx").then((file) => ({ default: file.LegalPage })),
  "log-search": () =>
    import("../blocks/log-search/log-search.tsx").then((file) => ({ default: file.LogSearch })),
  "logos-marquee": () =>
    import("../blocks/logos-marquee/logos-marquee.tsx").then((file) => ({
      default: file.LogosMarquee,
    })),
  "logos-row": () =>
    import("../blocks/logos-row/logos-row.tsx").then((file) => ({ default: file.LogosRow })),
  "merge-duplicates": () =>
    import("../blocks/merge-duplicates/merge-duplicates.tsx").then((file) => ({
      default: file.MergeDuplicates,
    })),
  "new-password": () =>
    import("../blocks/new-password/new-password.tsx").then((file) => ({
      default: file.NewPassword,
    })),
  "newsletter-inline": () =>
    import("../blocks/newsletter-inline/newsletter-inline.tsx").then((file) => ({
      default: file.NewsletterInline,
    })),
  "newsletter-preview": () =>
    import("../blocks/newsletter-preview/newsletter-preview.tsx").then((file) => ({
      default: file.NewsletterPreview,
    })),
  "newsletter-topics": () =>
    import("../blocks/newsletter-topics/newsletter-topics.tsx").then((file) => ({
      default: file.NewsletterTopics,
    })),
  "not-found-page": () =>
    import("../blocks/not-found-page/not-found-page.tsx").then((file) => ({
      default: file.NotFoundPage,
    })),
  "numbers-row": () =>
    import("../blocks/numbers-row/numbers-row.tsx").then((file) => ({ default: file.NumbersRow })),
  "numbers-split": () =>
    import("../blocks/numbers-split/numbers-split.tsx").then((file) => ({
      default: file.NumbersSplit,
    })),
  "order-confirmation": () =>
    import("../blocks/order-confirmation/order-confirmation.tsx").then((file) => ({
      default: file.OrderConfirmation,
    })),
  "order-list": () =>
    import("../blocks/order-list/order-list.tsx").then((file) => ({ default: file.OrderList })),
  "order-tracking": () =>
    import("../blocks/order-tracking/order-tracking.tsx").then((file) => ({
      default: file.OrderTracking,
    })),
  "page-intro-facts": () =>
    import("../blocks/page-intro-facts/page-intro-facts.tsx").then((file) => ({
      default: file.PageIntroFacts,
    })),
  "page-intro-plain": () =>
    import("../blocks/page-intro-plain/page-intro-plain.tsx").then((file) => ({
      default: file.PageIntroPlain,
    })),
  "panel-alert-rule": () =>
    import("../blocks/panel-alert-rule/panel-alert-rule.tsx").then((file) => ({
      default: file.PanelAlertRule,
    })),
  "panel-attention": () =>
    import("../blocks/panel-attention/panel-attention.tsx").then((file) => ({
      default: file.PanelAttention,
    })),
  "panel-trend": () =>
    import("../blocks/panel-trend/panel-trend.tsx").then((file) => ({ default: file.PanelTrend })),
  "payment-failed": () =>
    import("../blocks/payment-failed/payment-failed.tsx").then((file) => ({
      default: file.PaymentFailed,
    })),
  "people-directory": () =>
    import("../blocks/people-directory/people-directory.tsx").then((file) => ({
      default: file.PeopleDirectory,
    })),
  "pricing-cards": () =>
    import("../blocks/pricing-cards/pricing-cards.tsx").then((file) => ({
      default: file.PricingCards,
    })),
  "pricing-table": () =>
    import("../blocks/pricing-table/pricing-table.tsx").then((file) => ({
      default: file.PricingTable,
    })),
  "product-details": () =>
    import("../blocks/product-details/product-details.tsx").then((file) => ({
      default: file.ProductDetails,
    })),
  "product-list": () =>
    import("../blocks/product-list/product-list.tsx").then((file) => ({
      default: file.ProductList,
    })),
  "product-page": () =>
    import("../blocks/product-page/product-page.tsx").then((file) => ({
      default: file.ProductPage,
    })),
  "product-reviews": () =>
    import("../blocks/product-reviews/product-reviews.tsx").then((file) => ({
      default: file.ProductReviews,
    })),
  "product-shelf": () =>
    import("../blocks/product-shelf/product-shelf.tsx").then((file) => ({
      default: file.ProductShelf,
    })),
  "questions-accordion": () =>
    import("../blocks/questions-accordion/questions-accordion.tsx").then((file) => ({
      default: file.QuestionsAccordion,
    })),
  "questions-split": () =>
    import("../blocks/questions-split/questions-split.tsx").then((file) => ({
      default: file.QuestionsSplit,
    })),
  "record-page": () =>
    import("../blocks/record-page/record-page.tsx").then((file) => ({ default: file.RecordPage })),
  "report-page": () =>
    import("../blocks/report-page/report-page.tsx").then((file) => ({ default: file.ReportPage })),
  "return-request": () =>
    import("../blocks/return-request/return-request.tsx").then((file) => ({
      default: file.ReturnRequest,
    })),
  "search-results-page": () =>
    import("../blocks/search-results-page/search-results-page.tsx").then((file) => ({
      default: file.SearchResultsPage,
    })),
  "settings-account": () =>
    import("../blocks/settings-account/settings-account.tsx").then((file) => ({
      default: file.SettingsAccount,
    })),
  "settings-appearance": () =>
    import("../blocks/settings-appearance/settings-appearance.tsx").then((file) => ({
      default: file.SettingsAppearance,
    })),
  "settings-assistant": () =>
    import("../blocks/settings-assistant/settings-assistant.tsx").then((file) => ({
      default: file.SettingsAssistant,
    })),
  "settings-billing": () =>
    import("../blocks/settings-billing/settings-billing.tsx").then((file) => ({
      default: file.SettingsBilling,
    })),
  "settings-members": () =>
    import("../blocks/settings-members/settings-members.tsx").then((file) => ({
      default: file.SettingsMembers,
    })),
  "settings-notifications": () =>
    import("../blocks/settings-notifications/settings-notifications.tsx").then((file) => ({
      default: file.SettingsNotifications,
    })),
  "settings-page": () =>
    import("../blocks/settings-page/settings-page.tsx").then((file) => ({
      default: file.SettingsPage,
    })),
  "settings-password": () =>
    import("../blocks/settings-password/settings-password.tsx").then((file) => ({
      default: file.SettingsPassword,
    })),
  "settings-plans": () =>
    import("../blocks/settings-plans/settings-plans.tsx").then((file) => ({
      default: file.SettingsPlans,
    })),
  "settings-profile": () =>
    import("../blocks/settings-profile/settings-profile.tsx").then((file) => ({
      default: file.SettingsProfile,
    })),
  "settings-security": () =>
    import("../blocks/settings-security/settings-security.tsx").then((file) => ({
      default: file.SettingsSecurity,
    })),
  "settings-sessions": () =>
    import("../blocks/settings-sessions/settings-sessions.tsx").then((file) => ({
      default: file.SettingsSessions,
    })),
  "settings-shell": () =>
    import("../blocks/settings-shell/settings-shell.tsx").then((file) => ({
      default: file.SettingsShell,
    })),
  "settings-usage": () =>
    import("../blocks/settings-usage/settings-usage.tsx").then((file) => ({
      default: file.SettingsUsage,
    })),
  "shell-sidebar": () =>
    import("../blocks/shell-sidebar/shell-sidebar.tsx").then((file) => ({
      default: file.ShellSidebar,
    })),
  "shop-campaign": () =>
    import("../blocks/shop-campaign/shop-campaign.tsx").then((file) => ({
      default: file.ShopCampaign,
    })),
  "sign-in-card": () =>
    import("../blocks/sign-in-card/sign-in-card.tsx").then((file) => ({
      default: file.SignInCard,
    })),
  "sign-up-card": () =>
    import("../blocks/sign-up-card/sign-up-card.tsx").then((file) => ({
      default: file.SignUpCard,
    })),
  "site-footer-app": () =>
    import("../blocks/site-footer-app/site-footer-app.tsx").then((file) => ({
      default: file.SiteFooterApp,
    })),
  "site-footer-columns": () =>
    import("../blocks/site-footer-columns/site-footer-columns.tsx").then((file) => ({
      default: file.SiteFooterColumns,
    })),
  "site-footer-contact": () =>
    import("../blocks/site-footer-contact/site-footer-contact.tsx").then((file) => ({
      default: file.SiteFooterContact,
    })),
  "site-footer-directory": () =>
    import("../blocks/site-footer-directory/site-footer-directory.tsx").then((file) => ({
      default: file.SiteFooterDirectory,
    })),
  "site-footer-docs": () =>
    import("../blocks/site-footer-docs/site-footer-docs.tsx").then((file) => ({
      default: file.SiteFooterDocs,
    })),
  "site-footer-email": () =>
    import("../blocks/site-footer-email/site-footer-email.tsx").then((file) => ({
      default: file.SiteFooterEmail,
    })),
  "site-footer-newsletter": () =>
    import("../blocks/site-footer-newsletter/site-footer-newsletter.tsx").then((file) => ({
      default: file.SiteFooterNewsletter,
    })),
  "site-footer-publication": () =>
    import("../blocks/site-footer-publication/site-footer-publication.tsx").then((file) => ({
      default: file.SiteFooterPublication,
    })),
  "site-footer-shop": () =>
    import("../blocks/site-footer-shop/site-footer-shop.tsx").then((file) => ({
      default: file.SiteFooterShop,
    })),
  "site-footer-simple": () =>
    import("../blocks/site-footer-simple/site-footer-simple.tsx").then((file) => ({
      default: file.SiteFooterSimple,
    })),
  "site-footer-wordmark": () =>
    import("../blocks/site-footer-wordmark/site-footer-wordmark.tsx").then((file) => ({
      default: file.SiteFooterWordmark,
    })),
  "site-header-docs": () =>
    import("../blocks/site-header-docs/site-header-docs.tsx").then((file) => ({
      default: file.SiteHeaderDocs,
    })),
  "site-header-floating": () =>
    import("../blocks/site-header-floating/site-header-floating.tsx").then((file) => ({
      default: file.SiteHeaderFloating,
    })),
  "site-header-focus": () =>
    import("../blocks/site-header-focus/site-header-focus.tsx").then((file) => ({
      default: file.SiteHeaderFocus,
    })),
  "site-header-fullscreen": () =>
    import("../blocks/site-header-fullscreen/site-header-fullscreen.tsx").then((file) => ({
      default: file.SiteHeaderFullscreen,
    })),
  "site-header-menus": () =>
    import("../blocks/site-header-menus/site-header-menus.tsx").then((file) => ({
      default: file.SiteHeaderMenus,
    })),
  "site-header-one-page": () =>
    import("../blocks/site-header-one-page/site-header-one-page.tsx").then((file) => ({
      default: file.SiteHeaderOnePage,
    })),
  "site-header-over-hero": () =>
    import("../blocks/site-header-over-hero/site-header-over-hero.tsx").then((file) => ({
      default: file.SiteHeaderOverHero,
    })),
  "site-header-publication": () =>
    import("../blocks/site-header-publication/site-header-publication.tsx").then((file) => ({
      default: file.SiteHeaderPublication,
    })),
  "site-header-shop": () =>
    import("../blocks/site-header-shop/site-header-shop.tsx").then((file) => ({
      default: file.SiteHeaderShop,
    })),
  "site-header-simple": () =>
    import("../blocks/site-header-simple/site-header-simple.tsx").then((file) => ({
      default: file.SiteHeaderSimple,
    })),
  "status-page": () =>
    import("../blocks/status-page/status-page.tsx").then((file) => ({ default: file.StatusPage })),
  "steps-row": () =>
    import("../blocks/steps-row/steps-row.tsx").then((file) => ({ default: file.StepsRow })),
  "steps-timeline": () =>
    import("../blocks/steps-timeline/steps-timeline.tsx").then((file) => ({
      default: file.StepsTimeline,
    })),
  "table-beside": () =>
    import("../blocks/table-beside/table-beside.tsx").then((file) => ({
      default: file.TableBeside,
    })),
  "table-booking": () =>
    import("../blocks/table-booking/table-booking.tsx").then((file) => ({
      default: file.TableBooking,
    })),
  "table-screen": () =>
    import("../blocks/table-screen/table-screen.tsx").then((file) => ({
      default: file.TableScreen,
    })),
  "team-grid": () =>
    import("../blocks/team-grid/team-grid.tsx").then((file) => ({ default: file.TeamGrid })),
  "team-hiring": () =>
    import("../blocks/team-hiring/team-hiring.tsx").then((file) => ({ default: file.TeamHiring })),
  "team-leaders": () =>
    import("../blocks/team-leaders/team-leaders.tsx").then((file) => ({
      default: file.TeamLeaders,
    })),
  "testimonial-single": () =>
    import("../blocks/testimonial-single/testimonial-single.tsx").then((file) => ({
      default: file.TestimonialSingle,
    })),
  "testimonial-split": () =>
    import("../blocks/testimonial-split/testimonial-split.tsx").then((file) => ({
      default: file.TestimonialSplit,
    })),
  "testimonials-carousel": () =>
    import("../blocks/testimonials-carousel/testimonials-carousel.tsx").then((file) => ({
      default: file.TestimonialsCarousel,
    })),
  "testimonials-cases": () =>
    import("../blocks/testimonials-cases/testimonials-cases.tsx").then((file) => ({
      default: file.TestimonialsCases,
    })),
  "testimonials-grid": () =>
    import("../blocks/testimonials-grid/testimonials-grid.tsx").then((file) => ({
      default: file.TestimonialsGrid,
    })),
  "two-step-challenge": () =>
    import("../blocks/two-step-challenge/two-step-challenge.tsx").then((file) => ({
      default: file.TwoStepChallenge,
    })),
  "two-step-setup": () =>
    import("../blocks/two-step-setup/two-step-setup.tsx").then((file) => ({
      default: file.TwoStepSetup,
    })),
  "verify-code": () =>
    import("../blocks/verify-code/verify-code.tsx").then((file) => ({ default: file.VerifyCode })),
} as const satisfies Readonly<Record<string, () => Promise<{ default: ComponentType }>>>;
