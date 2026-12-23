/** When the graph animates what changes: always with `on`, never with `off`, and with `auto` unless the user asked the system for less motion. With `auto`, a view may leave without animation what costs too much in a large graph */
export type AnimationsSetting = "auto" | "on" | "off";
