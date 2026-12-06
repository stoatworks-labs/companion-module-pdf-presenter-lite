import {
  sectionChoices,
  fileChoices,
  TRANSITION_EFFECT_CHOICES,
  TRANSITION_DIRECTION_CHOICES,
  TRANSITION_MIN_MS,
  TRANSITION_MAX_MS,
} from "./choices.js";

const PREFIX = "/pdfpresenter";

function send(self, path, args = []) {
  self.oscSend(
    self.config.remotehost,
    self.config.remoteport,
    `${PREFIX}${path}`,
    args,
  );
}

function transitionEffectOption() {
  return {
    id: "effect",
    type: "dropdown",
    label: "Effect",
    choices: TRANSITION_EFFECT_CHOICES,
    default: "fade",
  };
}

function transitionDirectionOption() {
  return {
    id: "direction",
    type: "dropdown",
    label: "Direction (push / wipe / cover / uncover only)",
    choices: TRANSITION_DIRECTION_CHOICES,
    default: "left",
  };
}

function transitionDurationOption() {
  return {
    id: "durationMs",
    type: "number",
    label: "Duration (ms)",
    min: TRANSITION_MIN_MS,
    max: TRANSITION_MAX_MS,
    default: 500,
    useVariables: true,
  };
}

/** The option arrives already expanded: Companion resolves a `useVariables`
 *  field before invoking the callback. `parseVariablesInField` does not exist
 *  in base 2.x — nor does `parseVariablesInString` — and calling it throws when
 *  the action fires, while the module still loads cleanly. */
function sendTransitionDuration(self, raw) {
  const ms = parseInt(String(raw), 10);
  if (isNaN(ms)) return;
  send(self, "/slideshow/transition/setduration", [{ type: "i", value: ms }]);
}

function slideNumberOption(defaultValue = 1) {
  return {
    id: "slideNumber",
    type: "number",
    label: "Slide number",
    min: 1,
    default: defaultValue,
    useVariables: true,
  };
}

export default function UpdateActions(self) {
  const sections = sectionChoices(self);
  const files = fileChoices(self);

  self.setActionDefinitions({
    next: {
      name: "Next slide",
      options: [],
      callback: async () => send(self, "/next"),
    },
    previous: {
      name: "Previous slide",
      options: [],
      callback: async () => send(self, "/previous"),
    },
    goto_slide: {
      name: "Go to slide number",
      options: [slideNumberOption()],
      callback: async (event) => {
        const n = parseInt(String(event.options.slideNumber), 10);
        if (!isNaN(n)) send(self, "/goto/slide", [{ type: "i", value: n }]);
      },
    },
    goto_first_slide: {
      name: "Go to first slide",
      options: [],
      callback: async () => send(self, "/goto/slide/first"),
    },
    goto_last_slide: {
      name: "Go to last slide",
      options: [],
      callback: async () => send(self, "/goto/slide/last"),
    },
    goto_section: {
      name: "Go to first slide of section",
      options: [
        {
          id: "sectionName",
          type: "dropdown",
          label: "Section",
          choices: sections,
          default: sections[0]?.id ?? "",
          allowCustom: true,
          useVariables: true,
        },
      ],
      callback: async (event) => {
        const name = String(event.options.sectionName);
        send(self, "/goto/section", [{ type: "s", value: name }]);
      },
    },
    goto_next_section: {
      name: "Go to first slide of next section",
      options: [],
      callback: async () => {
        const n = self.state.nextSectionFirstSlide;
        if (n) send(self, "/goto/slide", [{ type: "i", value: n }]);
      },
    },
    goto_previous_section: {
      name: "Go to first slide of previous section",
      options: [],
      callback: async () => {
        const n = self.state.previousSectionFirstSlide;
        if (n) send(self, "/goto/slide", [{ type: "i", value: n }]);
      },
    },
    start_slideshow_top: {
      name: "Start Output from first slide",
      options: [],
      callback: async () =>
        send(self, "/slideshow/start", [{ type: "i", value: 1 }]),
    },
    start_slideshow_current: {
      name: "Start Output from current slide",
      options: [],
      callback: async () => send(self, "/slideshow/start/current"),
    },
    end_slideshow: {
      name: "Close Output",
      options: [],
      callback: async () => send(self, "/slideshow/end"),
    },
    toggle_black: {
      name: "Toggle black screen",
      options: [],
      callback: async () => send(self, "/slideshow/black"),
    },
    toggle_white: {
      name: "Toggle white screen",
      options: [],
      callback: async () => send(self, "/slideshow/white"),
    },
    toggle_laser_pointer: {
      name: "Toggle laser pointer overlay",
      options: [],
      callback: async () => send(self, "/slideshow/laserpointer"),
    },
    set_wallpaper: {
      name: "Set current slide as desktop wallpaper",
      options: [
        {
          id: "width",
          type: "number",
          label: "Width (px)",
          min: 1,
          default: 1920,
        },
        {
          id: "height",
          type: "number",
          label: "Height (px)",
          min: 1,
          default: 1080,
        },
      ],
      callback: async (event) =>
        send(self, "/slideshow/setwallpaper", [
          { type: "i", value: event.options.width },
          { type: "i", value: event.options.height },
        ]),
    },
    set_transition: {
      name: "Set slide transition (effect, direction and duration)",
      options: [
        transitionEffectOption(),
        transitionDirectionOption(),
        transitionDurationOption(),
      ],
      callback: async (event) => {
        send(self, "/slideshow/transition/seteffect", [
          { type: "s", value: String(event.options.effect) },
        ]);
        send(self, "/slideshow/transition/setdirection", [
          { type: "s", value: String(event.options.direction) },
        ]);
        sendTransitionDuration(self, event.options.durationMs);
      },
    },
    set_transition_effect: {
      name: "Set slide transition effect",
      options: [transitionEffectOption()],
      callback: async (event) =>
        send(self, "/slideshow/transition/seteffect", [
          { type: "s", value: String(event.options.effect) },
        ]),
    },
    set_transition_direction: {
      name: "Set slide transition direction",
      options: [transitionDirectionOption()],
      callback: async (event) =>
        send(self, "/slideshow/transition/setdirection", [
          { type: "s", value: String(event.options.direction) },
        ]),
    },
    set_transition_duration: {
      name: "Set slide transition duration",
      options: [transitionDurationOption()],
      callback: async (event) =>
        sendTransitionDuration(self, event.options.durationMs),
    },
    pause_auto_advance: {
      name: "Pause auto-advance",
      options: [],
      callback: async () => send(self, "/slideshow/pause"),
    },
    resume_auto_advance: {
      name: "Resume auto-advance",
      options: [],
      callback: async () => send(self, "/slideshow/resume"),
    },
    // No argument toggles in the app; 1 and 0 set it outright, so a button can
    // be made safe to press twice.
    set_loop: {
      name: "Loop (Next from the last slide goes to the first)",
      options: [
        {
          id: "mode",
          type: "dropdown",
          label: "Loop",
          choices: [
            { id: "toggle", label: "Toggle" },
            { id: "on", label: "On" },
            { id: "off", label: "Off" },
          ],
          default: "toggle",
        },
      ],
      callback: async (event) => {
        const mode = event.options.mode;
        send(
          self,
          "/slideshow/loop",
          mode === "on" || mode === "off"
            ? [{ type: "i", value: mode === "on" ? 1 : 0 }]
            : [],
        );
      },
    },
    enable_actions: {
      name: "Enable OSC actions",
      options: [],
      callback: async () => send(self, "/actions/enable"),
    },
    disable_actions: {
      name: "Disable OSC actions",
      options: [],
      callback: async () => send(self, "/actions/disable"),
    },
    enable_feedbacks: {
      name: "Enable OSC feedback",
      options: [],
      callback: async () => send(self, "/feedbacks/enable"),
    },
    disable_feedbacks: {
      name: "Disable OSC feedback",
      options: [],
      callback: async () => send(self, "/feedbacks/disable"),
    },
    refresh_feedbacks: {
      name: "Request feedback refresh",
      options: [],
      callback: async () => send(self, "/feedbacks/refresh"),
    },
    set_files_path: {
      name: "Set watched folder",
      options: [
        {
          id: "relativePath",
          type: "textinput",
          label: "Folder path, relative to home directory",
          default: "",
          useVariables: true,
        },
      ],
      callback: async (event) => {
        const path = String(event.options.relativePath);
        send(self, "/files/setpath", [{ type: "s", value: path }]);
      },
    },
    request_files_list: {
      name: "Request watched-folder file list",
      options: [],
      callback: async () => send(self, "/files/list"),
    },
    open_file: {
      name: "Open file from watched folder",
      options: [
        {
          id: "filename",
          type: "dropdown",
          label: "File",
          choices: files,
          default: files[0]?.id ?? "",
          allowCustom: true,
          useVariables: true,
        },
      ],
      callback: async (event) => {
        const filename = String(event.options.filename);
        send(self, "/files/open", [{ type: "s", value: filename }]);
      },
    },
  });
}
