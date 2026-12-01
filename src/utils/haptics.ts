import { Platform, Vibration } from "react-native";
import * as Haptics from "expo-haptics";

export async function vibrar() {
  if (Platform.OS === "android") {
    Vibration.vibrate(100);
  } else {
    await Haptics.selectionAsync();
  }
}

export async function vibrarErro() {
  if (Platform.OS === "android") {
    Vibration.vibrate(200);
  } else {
    await Haptics.notificationAsync(
      Haptics.NotificationFeedbackType.Warning
    );
  }
}