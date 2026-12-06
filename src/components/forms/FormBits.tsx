import { type JSX, Text, View } from "nsh";

/** 标签在上、控件在下。 */
export function FormField(props: {
  label: string;
  hint?: string;
  children?: JSX.Element;
}) {
  return (
    <View class="gap-1.5">
      <View class="flex-row items-baseline justify-between">
        <Text class="text-xs text-muted-foreground">{props.label}</Text>
        {props.hint ? (
          <Text class="text-[10px] text-muted-foreground/60">
            {props.hint}
          </Text>
        ) : null}
      </View>
      {props.children}
    </View>
  );
}
