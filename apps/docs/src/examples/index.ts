import type { ComponentType } from "react";
import AccordionBasic from "./accordion-basic";
import AccordionMultiple from "./accordion-multiple";
import AlertBasic from "./alert-basic";
import AlertDialogBasic from "./alert-dialog-basic";
import AlertStatus from "./alert-status";
import AuroraHero from "./aurora-hero";
import AvatarBasic from "./avatar-basic";
import AvatarGroupExample from "./avatar-group";
import BadgeVariants from "./badge-variants";
import BarChartBasic from "./bar-chart-basic";
import BarChartGrouped from "./bar-chart-grouped";
import BarChartHorizontal from "./bar-chart-horizontal";
import BarChartNegative from "./bar-chart-negative";
import BreadcrumbsBasic from "./breadcrumbs-basic";
import BreadcrumbsCollapsed from "./breadcrumbs-collapsed";
import ButtonInAForm from "./button-in-a-form";
import ButtonLoading from "./button-loading";
import ButtonSizes from "./button-sizes";
import ButtonVariants from "./button-variants";
import CardBasic from "./card-basic";
import CardTeam from "./card-team";
import CheckboxBasic from "./checkbox-basic";
import CheckboxDescription from "./checkbox-description";
import CheckboxGroupExample from "./checkbox-group";
import CheckboxTerms from "./checkbox-terms";
import CollapsibleBasic from "./collapsible-basic";
import ComboboxBasic from "./combobox-basic";
import ComboboxField from "./combobox-field";
import ComboboxMultiple from "./combobox-multiple";
import ComboboxObjects from "./combobox-objects";
import ContextMenuBasic from "./context-menu-basic";
import DialogBasic from "./dialog-basic";
import DialogSeveralTriggers from "./dialog-several-triggers";
import DonutChartBasic from "./donut-chart-basic";
import DonutChartOther from "./donut-chart-other";
import DrawerBasic from "./drawer-basic";
import DrawerSides from "./drawer-sides";
import FieldBasic from "./field-basic";
import FieldErrorExample from "./field-error";
import FieldFieldset from "./field-fieldset";
import FieldTerms from "./field-terms";
import FormBasic from "./form-basic";
import FormReactAction from "./form-react-action";
import FormReset from "./form-reset";
import FormServerErrors from "./form-server-errors";
import GradientTextBasic from "./gradient-text-basic";
import GradientTextCustom from "./gradient-text-custom";
import InputBasic from "./input-basic";
import InputInvalid from "./input-invalid";
import KbdBasic from "./kbd-basic";
import LabelBasic from "./label-basic";
import LineChartBasic from "./line-chart-basic";
import LineChartComparison from "./line-chart-comparison";
import LineChartGaps from "./line-chart-gaps";
import MenuAlertDialog from "./menu-alert-dialog";
import MenuBasic from "./menu-basic";
import MenuCheckboxRadio from "./menu-checkbox-radio";
import MenuSubmenu from "./menu-submenu";
import NumberFieldBasic from "./number-field-basic";
import NumberFieldCurrency from "./number-field-currency";
import PaginationBasic from "./pagination-basic";
import PopoverBasic from "./popover-basic";
import PreviewCardBasic from "./preview-card-basic";
import ProgressBasic from "./progress-basic";
import ProgressIndeterminate from "./progress-indeterminate";
import RadioGroupBasic from "./radio-group-basic";
import RadioGroupDescription from "./radio-group-description";
import ScrollAreaBasic from "./scroll-area-basic";
import ScrollAreaHorizontal from "./scroll-area-horizontal";
import SelectBasic from "./select-basic";
import SelectGroups from "./select-groups";
import SelectMultiple from "./select-multiple";
import SelectObjects from "./select-objects";
import SeparatorBasic from "./separator-basic";
import SkeletonBasic from "./skeleton-basic";
import SliderBasic from "./slider-basic";
import SliderRange from "./slider-range";
import SparklineArea from "./sparkline-area";
import SparklineBasic from "./sparkline-basic";
import SpinnerBasic from "./spinner-basic";
import SwitchBasic from "./switch-basic";
import SwitchDescription from "./switch-description";
import TableBasic from "./table-basic";
import TableSelectable from "./table-selectable";
import TableSortable from "./table-sortable";
import TabsBasic from "./tabs-basic";
import TabsVertical from "./tabs-vertical";
import TextareaAutoGrow from "./textarea-auto-grow";
import TextareaBasic from "./textarea-basic";
import ToastAction from "./toast-action";
import ToastBasic from "./toast-basic";
import ToastPromise from "./toast-promise";
import ToastStatus from "./toast-status";
import ToggleBasic from "./toggle-basic";
import ToggleGroupBasic from "./toggle-group-basic";
import ToggleGroupMultiple from "./toggle-group-multiple";
import ToggleOutline from "./toggle-outline";
import TooltipBasic from "./tooltip-basic";
import TooltipDisabled from "./tooltip-disabled";
import TooltipToolbar from "./tooltip-toolbar";
import UseInViewBasic from "./use-in-view-basic";
import UsePageVisibleTimer from "./use-page-visible-timer";
import UseReducedMotionScroll from "./use-reduced-motion-scroll";

/** Every example, by file name. The docs page shows each one live, with its file as the code. */
export const examples: Record<string, ComponentType> = {
  "accordion-basic": AccordionBasic,
  "accordion-multiple": AccordionMultiple,
  "alert-basic": AlertBasic,
  "alert-dialog-basic": AlertDialogBasic,
  "alert-status": AlertStatus,
  "aurora-hero": AuroraHero,
  "avatar-basic": AvatarBasic,
  "avatar-group": AvatarGroupExample,
  "badge-variants": BadgeVariants,
  "bar-chart-basic": BarChartBasic,
  "bar-chart-grouped": BarChartGrouped,
  "bar-chart-horizontal": BarChartHorizontal,
  "bar-chart-negative": BarChartNegative,
  "breadcrumbs-basic": BreadcrumbsBasic,
  "breadcrumbs-collapsed": BreadcrumbsCollapsed,
  "button-in-a-form": ButtonInAForm,
  "button-loading": ButtonLoading,
  "button-sizes": ButtonSizes,
  "button-variants": ButtonVariants,
  "card-basic": CardBasic,
  "card-team": CardTeam,
  "checkbox-basic": CheckboxBasic,
  "checkbox-description": CheckboxDescription,
  "checkbox-group": CheckboxGroupExample,
  "checkbox-terms": CheckboxTerms,
  "collapsible-basic": CollapsibleBasic,
  "combobox-basic": ComboboxBasic,
  "combobox-field": ComboboxField,
  "combobox-multiple": ComboboxMultiple,
  "combobox-objects": ComboboxObjects,
  "context-menu-basic": ContextMenuBasic,
  "dialog-basic": DialogBasic,
  "dialog-several-triggers": DialogSeveralTriggers,
  "donut-chart-basic": DonutChartBasic,
  "donut-chart-other": DonutChartOther,
  "drawer-basic": DrawerBasic,
  "drawer-sides": DrawerSides,
  "field-basic": FieldBasic,
  "field-error": FieldErrorExample,
  "field-fieldset": FieldFieldset,
  "field-terms": FieldTerms,
  "form-basic": FormBasic,
  "form-react-action": FormReactAction,
  "form-reset": FormReset,
  "form-server-errors": FormServerErrors,
  "gradient-text-basic": GradientTextBasic,
  "gradient-text-custom": GradientTextCustom,
  "input-basic": InputBasic,
  "input-invalid": InputInvalid,
  "kbd-basic": KbdBasic,
  "label-basic": LabelBasic,
  "line-chart-basic": LineChartBasic,
  "line-chart-comparison": LineChartComparison,
  "line-chart-gaps": LineChartGaps,
  "menu-alert-dialog": MenuAlertDialog,
  "menu-basic": MenuBasic,
  "menu-checkbox-radio": MenuCheckboxRadio,
  "menu-submenu": MenuSubmenu,
  "number-field-basic": NumberFieldBasic,
  "number-field-currency": NumberFieldCurrency,
  "pagination-basic": PaginationBasic,
  "popover-basic": PopoverBasic,
  "preview-card-basic": PreviewCardBasic,
  "progress-basic": ProgressBasic,
  "progress-indeterminate": ProgressIndeterminate,
  "radio-group-basic": RadioGroupBasic,
  "radio-group-description": RadioGroupDescription,
  "scroll-area-basic": ScrollAreaBasic,
  "scroll-area-horizontal": ScrollAreaHorizontal,
  "select-basic": SelectBasic,
  "select-groups": SelectGroups,
  "select-multiple": SelectMultiple,
  "select-objects": SelectObjects,
  "separator-basic": SeparatorBasic,
  "skeleton-basic": SkeletonBasic,
  "slider-basic": SliderBasic,
  "slider-range": SliderRange,
  "sparkline-area": SparklineArea,
  "sparkline-basic": SparklineBasic,
  "spinner-basic": SpinnerBasic,
  "switch-basic": SwitchBasic,
  "switch-description": SwitchDescription,
  "table-basic": TableBasic,
  "table-selectable": TableSelectable,
  "table-sortable": TableSortable,
  "tabs-basic": TabsBasic,
  "tabs-vertical": TabsVertical,
  "textarea-auto-grow": TextareaAutoGrow,
  "textarea-basic": TextareaBasic,
  "toast-action": ToastAction,
  "toast-basic": ToastBasic,
  "toast-promise": ToastPromise,
  "toast-status": ToastStatus,
  "toggle-basic": ToggleBasic,
  "toggle-group-basic": ToggleGroupBasic,
  "toggle-group-multiple": ToggleGroupMultiple,
  "toggle-outline": ToggleOutline,
  "tooltip-basic": TooltipBasic,
  "tooltip-disabled": TooltipDisabled,
  "tooltip-toolbar": TooltipToolbar,
  "use-in-view-basic": UseInViewBasic,
  "use-page-visible-timer": UsePageVisibleTimer,
  "use-reduced-motion-scroll": UseReducedMotionScroll,
};
