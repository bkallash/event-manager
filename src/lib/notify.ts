import { notifications } from "@mantine/notifications";
import { IconCheck, IconX } from "@tabler/icons-react";
import { createElement } from "react";

function notify(title: string, message: string, color: string, Icon: typeof IconCheck) {
  notifications.show({
    title,
    message,
    color,
    icon: createElement(Icon, { size: 18, "aria-hidden": true }),
    withBorder: true,
    closeButtonProps: { "aria-label": "Dismiss notification" },
  });
}

export const notifySuccess = (message: string) => notify("Success", message, "teal", IconCheck);

export const notifyError = (message: string) => notify("Error", message, "red", IconX);
