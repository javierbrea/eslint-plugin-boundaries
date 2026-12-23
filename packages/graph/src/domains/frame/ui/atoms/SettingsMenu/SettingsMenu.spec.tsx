import { ICON_PATHS, renderInRoot } from "@boundaries/ui-kit/testing";

import type { AnimationsSetting } from "@/domains/session/helpers/settings";

import { SettingsMenu } from "./SettingsMenu";
import { SettingsMenuPom } from "./SettingsMenu.pom";

/**
 * Renders the settings inside the theme root.
 * @param animations The current choice about the animations.
 * @returns The page object of the settings and the spy that receives another choice.
 */
function renderSettings(animations: AnimationsSetting = "auto"): {
  settings: SettingsMenuPom;
  onAnimationsChange: jest.Mock<void, [AnimationsSetting]>;
} {
  const onAnimationsChange: jest.Mock<void, [AnimationsSetting]> = jest.fn();

  renderInRoot(
    <SettingsMenu
      animations={animations}
      onAnimationsChange={onAnimationsChange}
    />
  );
  return { settings: new SettingsMenuPom(), onAnimationsChange };
}

describe("SettingsMenu", () => {
  describe("the button", () => {
    it("should be a muted gear named Settings", () => {
      // Arrange
      const { settings } = renderSettings();

      // Act
      const isNamed = settings.isButtonNamed("Settings");
      const { icon, color } = settings;

      // Assert
      expect(isNamed).toBe(true);
      expect(icon.pathData).toBe(ICON_PATHS.gear);
      expect(icon.isHidden).toBe(true);
      expect(icon.width).toBe("16");
      expect(color).toBe("var(--jsb-muted)");
    });

    it("should say Settings in a tooltip when the pointer is on it", async () => {
      // Arrange
      const { settings } = renderSettings();

      // Act
      await settings.hover();
      const tooltip = await settings.waitForTooltip();

      // Assert
      expect(tooltip).toBe("Settings");
    });

    it("should announce a menu that is closed until it is pressed", () => {
      // Arrange
      const { settings } = renderSettings();

      // Act
      const { popup, isExpanded, controlledId, isOpen } = settings;

      // Assert
      expect(popup).toBe("menu");
      expect(isExpanded).toBe(false);
      expect(controlledId).toBeNull();
      expect(isOpen).toBe(false);
    });

    it("should open the menu that it controls when it is pressed, and say so", () => {
      // Arrange
      const { settings } = renderSettings();

      // Act
      settings.open();

      // Assert
      expect(settings.isOpen).toBe(true);
      expect(settings.isExpanded).toBe(true);
      expect(settings.isControllingMenu).toBe(true);
    });
  });

  describe("the menu", () => {
    it("should name itself and the group of the animations", () => {
      // Arrange
      const { settings } = renderSettings();

      // Act
      settings.open();

      // Assert
      expect(settings.menuNames).toEqual(["Settings"]);
      expect(settings.groupNames).toEqual(["Animations"]);
    });

    it("should hold no item of a plain list for assistive technology, only the group and its options", () => {
      // Arrange
      const { settings } = renderSettings();

      // Act
      settings.open();

      // Assert
      expect(settings.plainItemCount).toBe(0);
    });

    it.each<[AnimationsSetting, string, (string | null)[]]>([
      ["auto", "Auto", [ICON_PATHS.check, null, null]],
      ["on", "On", [null, ICON_PATHS.check, null]],
      ["off", "Off", [null, null, ICON_PATHS.check]],
    ])(
      "should list the three choices with %s checked and with the focus",
      (animations, label, checkPaths) => {
        // Arrange
        const { settings } = renderSettings(animations);

        // Act
        settings.open();

        // Assert
        expect(settings.optionLabels).toEqual(["Auto", "On", "Off"]);
        expect(settings.checkedLabels).toEqual([label]);
        expect(settings.checkPaths).toEqual(checkPaths);
        expect(settings.focusedLabel).toBe(label);
      }
    );

    it.each<[string, AnimationsSetting, AnimationsSetting]>([
      ["Auto", "off", "auto"],
      ["On", "auto", "on"],
      ["Off", "auto", "off"],
    ])(
      "should tell once that the user picks %s, and close",
      async (label, current, picked) => {
        // Arrange
        const { settings, onAnimationsChange } = renderSettings(current);
        settings.open();

        // Act
        settings.pick(label);
        const { isExpanded } = settings;
        await settings.waitUntilClosed();

        // Assert
        expect(onAnimationsChange.mock.calls).toEqual([[picked]]);
        expect(isExpanded).toBe(false);
        expect(settings.isOpen).toBe(false);
      }
    );

    it("should only close when the user picks the current choice", async () => {
      // Arrange
      const { settings, onAnimationsChange } = renderSettings("on");
      settings.open();

      // Act
      settings.pick("On");
      await settings.waitUntilClosed();

      // Assert
      expect(onAnimationsChange).not.toHaveBeenCalled();
      expect(settings.isExpanded).toBe(false);
    });

    it("should close with the Escape key, choose nothing and give the focus back to the button", async () => {
      // Arrange
      const { settings, onAnimationsChange } = renderSettings();
      settings.open();
      const { isFocused } = settings;

      // Act
      settings.close();
      await settings.waitUntilClosed();

      // Assert
      expect(isFocused).toBe(false);
      expect(settings.isFocused).toBe(true);
      expect(settings.isExpanded).toBe(false);
      expect(onAnimationsChange).not.toHaveBeenCalled();
    });
  });

  describe("the keyboard", () => {
    it.each<[string, AnimationsSetting, string]>([
      ["ArrowDown", "auto", "On"],
      ["ArrowDown", "off", "Auto"],
      ["ArrowUp", "off", "On"],
      ["ArrowUp", "auto", "Off"],
      ["End", "auto", "Off"],
      ["Home", "off", "Auto"],
    ])(
      "should move the focus with %s from %s to %s, and choose nothing",
      (key, from, to) => {
        // Arrange
        const { settings, onAnimationsChange } = renderSettings(from);
        settings.open();

        // Act
        settings.press(key);

        // Assert
        expect(settings.focusedLabel).toBe(to);
        expect(onAnimationsChange).not.toHaveBeenCalled();
      }
    );
  });
});
