import { Text, View } from "nsh";
import { Button } from "nsh/base";

export type CreateStep = {
  key: string;
  label: string;
};

export function CreateStepper(props: {
  steps: CreateStep[];
  current: number;
}) {
  return (
    <View class="flex-row items-center gap-2">
      <Each of={props.steps} key={(item) => item.key}>
        {(item, index) => (
          <View class="flex-row items-center gap-2">
            <View
              class={
                props.current === index()
                  ? "rounded-full border border-primary/40 bg-primary/10 px-3 py-1.5"
                  : index() < props.current
                    ? "rounded-full border border-border bg-muted/40 px-3 py-1.5"
                    : "rounded-full border border-border px-3 py-1.5 opacity-50"
              }
            >
              <Text
                class={
                  props.current === index()
                    ? "text-xs text-primary"
                    : "text-xs text-muted-foreground"
                }
              >
                {index() + 1}. {item().label}
              </Text>
            </View>
            {() =>
              index() < props.steps.length - 1 ? (
                <Text class="text-[10px] text-border">/</Text>
              ) : null
            }
          </View>
        )}
      </Each>
    </View>
  );
}

export function CreateWizardFooter(props: {
  note: string;
  showPrev: boolean;
  showNext: boolean;
  nextLabel: string;
  trailing: string;
  nextDisabled?: boolean;
  nextBusy?: boolean;
  onPrev: () => void;
  onNext: () => void;
}) {
  return (
    <View class="flex-row items-center justify-between border-t border-border pt-4">
      <Text class="text-[11px] text-muted-foreground">{props.note}</Text>

      <View class="flex-row items-center gap-2">
        {() =>
          props.showPrev ? (
            <Button
              testID="create-prev"
              onPress={props.onPrev}
              class="rounded-md border border-border px-3 py-2 hover:bg-muted active:bg-muted"
            >
              <Text class="text-xs text-muted-foreground">上一步</Text>
            </Button>
          ) : null
        }

        {() =>
          props.showNext ? (
            <Button
              testID="create-next"
              onPress={props.onNext}
              disabled={props.nextDisabled ?? false}
              busy={props.nextBusy ?? false}
              class="rounded-md bg-primary px-4 py-2 hover:bg-primary/90 active:bg-primary/90 disabled:opacity-40"
            >
              <Text class="text-xs font-semibold text-primary-foreground">
                {props.nextLabel}
              </Text>
            </Button>
          ) : (
            <Text class="text-[11px] text-muted-foreground">
              {props.trailing}
            </Text>
          )
        }
      </View>
    </View>
  );
}
