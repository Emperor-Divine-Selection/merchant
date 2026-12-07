import { Image, Text, View } from "nsh";
import { Button } from "nsh/base";

import type { ProductImage } from "../../api/types";
import { StatusPill } from "../StatusPill";

export function ProductImagesPanel(props: {
  images: () => ProductImage[];
  uploading: () => boolean;
  saving: () => boolean;
  error: () => string | null;
  dirty: () => boolean;
  canManage: boolean;
  onUpload: () => void;
  onSetCover: (imageKey: string) => void;
  onMove: (index: number, offset: number) => void;
  onRemove: (imageKey: string) => void;
  onSave: () => void;
}) {
  return (
    <View class="gap-4 rounded-xl border border-border bg-card p-5">
      <View class="flex-row items-start justify-between gap-4">
        <View class="gap-0.5">
          <Text class="text-sm font-medium text-foreground">商品图集</Text>
          <Text class="text-[11px] text-muted-foreground">
            至少 1 张，恰好 1 张封面；支持 JPG / PNG，单张不超过 5 MB
          </Text>
        </View>

        {() =>
          props.canManage ? (
            <Button
              testID="product-images-upload"
              onPress={props.onUpload}
              disabled={props.uploading()}
              busy={props.uploading()}
              class="rounded-md border border-border bg-background px-3 py-2 hover:bg-muted active:bg-muted disabled:opacity-40"
            >
              <Text class="text-xs text-foreground">
                {props.uploading() ? "上传中…" : "上传图片"}
              </Text>
            </Button>
          ) : null
        }
      </View>

      {() => {
        const images = props.images();
        if (images.length === 0) {
          return (
            <View class="items-center justify-center rounded-lg border border-dashed border-border bg-background/40 py-10">
              <Text class="text-xs text-muted-foreground">
                还没有商品图，先上传一张
              </Text>
            </View>
          );
        }

        return (
          <View class="flex-row flex-wrap gap-3">
            <Each of={images} key={(image) => image.image_key}>
              {(image, index) => (
                <View class="w-[180px] gap-2 rounded-lg border border-border bg-background p-2">
                  <View class="relative h-28 w-full items-center justify-center overflow-hidden rounded-md bg-muted">
                    <Image src={image().image_url} class="h-28 w-full" />
                    {() =>
                      image().is_cover ? (
                        <View class="absolute left-1.5 top-1.5">
                          <StatusPill tone="success" label="封面" />
                        </View>
                      ) : null
                    }
                  </View>

                  {() =>
                    props.canManage ? (
                      <View class="flex-row flex-wrap gap-1">
                        {() =>
                          image().is_cover ? null : (
                            <Button
                              testID={`product-image-cover-${index()}`}
                              onPress={() => props.onSetCover(image().image_key)}
                              class="rounded border border-border px-1.5 py-1 hover:bg-muted active:bg-muted"
                            >
                              <Text class="text-[10px] text-muted-foreground">
                                设为封面
                              </Text>
                            </Button>
                          )
                        }
                        <Button
                          testID={`product-image-up-${index()}`}
                          onPress={() => props.onMove(index(), -1)}
                          disabled={index() === 0}
                          class="rounded border border-border px-1.5 py-1 hover:bg-muted active:bg-muted disabled:opacity-30"
                        >
                          <Text class="text-[10px] text-muted-foreground">
                            上移
                          </Text>
                        </Button>
                        <Button
                          testID={`product-image-down-${index()}`}
                          onPress={() => props.onMove(index(), 1)}
                          disabled={index() === images.length - 1}
                          class="rounded border border-border px-1.5 py-1 hover:bg-muted active:bg-muted disabled:opacity-30"
                        >
                          <Text class="text-[10px] text-muted-foreground">
                            下移
                          </Text>
                        </Button>
                        <Button
                          testID={`product-image-remove-${index()}`}
                          onPress={() => props.onRemove(image().image_key)}
                          class="rounded border border-destructive/30 bg-destructive/10 px-1.5 py-1 hover:bg-destructive/15 active:bg-destructive/20"
                        >
                          <Text class="text-[10px] text-destructive">
                            移除
                          </Text>
                        </Button>
                      </View>
                    ) : null
                  }
                </View>
              )}
            </Each>
          </View>
        );
      }}

      {() =>
        props.error() === null ? null : (
          <Text class="text-xs text-destructive">{props.error()}</Text>
        )
      }

      <View class="flex-row items-center justify-between border-t border-border pt-4">
        <Text class="text-[11px] text-muted-foreground">
          共 {props.images().length} 张
        </Text>
        {() =>
          props.canManage ? (
            <Button
              testID="product-images-save"
              onPress={props.onSave}
              disabled={!props.dirty() || props.saving()}
              busy={props.saving()}
              class="rounded-md bg-primary px-4 py-2 hover:bg-primary/90 active:bg-primary/90 disabled:opacity-40"
            >
              <Text class="text-xs font-semibold text-primary-foreground">
                {props.saving() ? "保存中…" : "保存图集"}
              </Text>
            </Button>
          ) : (
            <Text class="text-[11px] text-muted-foreground">
              没有修改权限
            </Text>
          )
        }
      </View>
    </View>
  );
}
