// Written by `npm run sync` from the pieces' own files. Don't edit it.

import type { Item } from "../content/item.ts";
import accordionItem from "../content/items/accordion.ts";
import alertItem from "../content/items/alert.ts";
import alertDialogItem from "../content/items/alert-dialog.ts";
import analyticsDashboardItem from "../content/items/analytics-dashboard.ts";
import auroraItem from "../content/items/aurora.ts";
import avatarItem from "../content/items/avatar.ts";
import badgeItem from "../content/items/badge.ts";
import barChartItem from "../content/items/bar-chart.ts";
import breadcrumbsItem from "../content/items/breadcrumbs.ts";
import buttonItem from "../content/items/button.ts";
import buttonVariantsItem from "../content/items/button-variants.ts";
import cardItem from "../content/items/card.ts";
import cardClassesItem from "../content/items/card-classes.ts";
import chartPartsItem from "../content/items/chart-parts.ts";
import chartUtilsItem from "../content/items/chart-utils.ts";
import checkboxItem from "../content/items/checkbox.ts";
import clipWhileMovingItem from "../content/items/clip-while-moving.ts";
import collapsibleItem from "../content/items/collapsible.ts";
import comboboxItem from "../content/items/combobox.ts";
import contextMenuItem from "../content/items/context-menu.ts";
import createIconItem from "../content/items/create-icon.ts";
import dialogItem from "../content/items/dialog.ts";
import dialogFrameItem from "../content/items/dialog-frame.ts";
import directionProviderItem from "../content/items/direction-provider.ts";
import donutChartItem from "../content/items/donut-chart.ts";
import drawerItem from "../content/items/drawer.ts";
import effectNumbersItem from "../content/items/effect-numbers.ts";
import fieldItem from "../content/items/field.ts";
import fieldStylesItem from "../content/items/field-styles.ts";
import formItem from "../content/items/form.ts";
import glowItem from "../content/items/glow.ts";
import gradientTextItem from "../content/items/gradient-text.ts";
import holdHiddenInputsItem from "../content/items/hold-hidden-inputs.ts";
import inputItem from "../content/items/input.ts";
import kbdItem from "../content/items/kbd.ts";
import keepOpenOnToastPressItem from "../content/items/keep-open-on-toast-press.ts";
import labelItem from "../content/items/label.ts";
import labelClassesItem from "../content/items/label-classes.ts";
import lineChartItem from "../content/items/line-chart.ts";
import menuItem from "../content/items/menu.ts";
import mergeClassNameItem from "../content/items/merge-class-name.ts";
import numberFieldItem from "../content/items/number-field.ts";
import paginationItem from "../content/items/pagination.ts";
import paginationRangeItem from "../content/items/pagination-range.ts";
import popoverItem from "../content/items/popover.ts";
import popupStylesItem from "../content/items/popup-styles.ts";
import previewCardItem from "../content/items/preview-card.ts";
import progressItem from "../content/items/progress.ts";
import radioGroupItem from "../content/items/radio-group.ts";
import scrollAreaItem from "../content/items/scroll-area.ts";
import selectItem from "../content/items/select.ts";
import separatorItem from "../content/items/separator.ts";
import skeletonItem from "../content/items/skeleton.ts";
import sliderItem from "../content/items/slider.ts";
import sparklineItem from "../content/items/sparkline.ts";
import spinnerItem from "../content/items/spinner.ts";
import statusStylesItem from "../content/items/status-styles.ts";
import switchItem from "../content/items/switch.ts";
import tableItem from "../content/items/table.ts";
import tabsItem from "../content/items/tabs.ts";
import textPiecesItem from "../content/items/text-pieces.ts";
import textareaItem from "../content/items/textarea.ts";
import themeItem from "../content/items/theme.ts";
import toastItem from "../content/items/toast.ts";
import toggleItem from "../content/items/toggle.ts";
import toggleGroupItem from "../content/items/toggle-group.ts";
import toggleStyleItem from "../content/items/toggle-style.ts";
import tooltipItem from "../content/items/tooltip.ts";
import useAttachItem from "../content/items/use-attach.ts";
import useFormResetItem from "../content/items/use-form-reset.ts";
import useFormatLocaleItem from "../content/items/use-format-locale.ts";
import useFrameItem from "../content/items/use-frame.ts";
import useInViewItem from "../content/items/use-in-view.ts";
import usePageVisibleItem from "../content/items/use-page-visible.ts";
import usePartItem from "../content/items/use-part.ts";
import usePointerFollowItem from "../content/items/use-pointer-follow.ts";
import useReducedMotionItem from "../content/items/use-reduced-motion.ts";
import useRevealItem from "../content/items/use-reveal.ts";
import useRevealInvalidItem from "../content/items/use-reveal-invalid.ts";
import useRunningItem from "../content/items/use-running.ts";

/** Every piece, in the order of every list. For server code and tests: a page that sends it to the browser sends everything. */
export const items: readonly Item[] = [
  buttonItem,
  checkboxItem,
  comboboxItem,
  fieldItem,
  formItem,
  inputItem,
  labelItem,
  numberFieldItem,
  radioGroupItem,
  selectItem,
  sliderItem,
  switchItem,
  textareaItem,
  toggleItem,
  toggleGroupItem,
  avatarItem,
  badgeItem,
  cardItem,
  kbdItem,
  tableItem,
  accordionItem,
  breadcrumbsItem,
  collapsibleItem,
  paginationItem,
  tabsItem,
  scrollAreaItem,
  separatorItem,
  alertDialogItem,
  contextMenuItem,
  dialogItem,
  drawerItem,
  menuItem,
  popoverItem,
  previewCardItem,
  tooltipItem,
  alertItem,
  progressItem,
  skeletonItem,
  spinnerItem,
  toastItem,
  barChartItem,
  donutChartItem,
  lineChartItem,
  sparklineItem,
  gradientTextItem,
  auroraItem,
  analyticsDashboardItem,
  themeItem,
  useInViewItem,
  usePageVisibleItem,
  useReducedMotionItem,
  buttonVariantsItem,
  cardClassesItem,
  chartPartsItem,
  chartUtilsItem,
  clipWhileMovingItem,
  createIconItem,
  dialogFrameItem,
  directionProviderItem,
  effectNumbersItem,
  fieldStylesItem,
  glowItem,
  holdHiddenInputsItem,
  keepOpenOnToastPressItem,
  labelClassesItem,
  mergeClassNameItem,
  paginationRangeItem,
  popupStylesItem,
  statusStylesItem,
  textPiecesItem,
  toggleStyleItem,
  useAttachItem,
  useFormatLocaleItem,
  useFormResetItem,
  useFrameItem,
  usePartItem,
  usePointerFollowItem,
  useRevealItem,
  useRevealInvalidItem,
  useRunningItem,
];
