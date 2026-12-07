import { Scroll, Text, View } from "nsh";

import { ListError } from "../components/list/ListError";
import { CreateAttributesStep } from "../components/products/create/CreateAttributesStep";
import { CreateBaseStep } from "../components/products/create/CreateBaseStep";
import { CreateImagesStep } from "../components/products/create/CreateImagesStep";
import { CreateSkuStep } from "../components/products/create/CreateSkuStep";
import { createWizardState } from "../components/products/create/create-wizard";
import {
  CreateStepper,
  CreateWizardFooter,
} from "../components/products/create/CreateWizardChrome";
import { auth } from "../stores/auth";
import { apiErrorMessage } from "../utils/api-error";

const STEPS = [
  { key: "base", label: "基础信息" },
  { key: "images", label: "图集" },
  { key: "attributes", label: "参数" },
  { key: "sku", label: "SKU" },
];

export function ProductCreate(props: { onCreated: (productId: string) => void }) {
  const wizard = createWizardState(props.onCreated);
  const step = wizard.step;

  if (!wizard.canCreate()) {
    return (
      <View class="w-full flex-1 bg-background p-6">
        <ListError
          message="没有创建商品的权限"
          onRetry={() => auth.refresh()}
        />
      </View>
    );
  }

  return (
    <View class="w-full flex-1 gap-5 bg-background p-6">
      <View class="gap-1">
        <Text class="text-[10px] uppercase tracking-[0.3em] text-muted-foreground">
          商品
        </Text>
        <Text class="text-2xl font-semibold tracking-[0.04em] text-foreground">
          新建商品
        </Text>
        <Text class="text-xs text-muted-foreground">
          按步骤填写，最后一次性创建草稿
        </Text>
      </View>

      <CreateStepper steps={STEPS} current={step()} />

      {() =>
        wizard.pageError() === null ? null : (
          <Text class="text-sm text-destructive">{wizard.pageError()}</Text>
        )
      }

      <Scroll class="flex-1">
        {() => {
          const categories = wizard.categories;
          if (categories.loading() && categories() === undefined) {
            return (
              <View class="min-h-[360px] items-center justify-center">
                <Text class="text-sm text-muted-foreground">
                  正在读取类目…
                </Text>
              </View>
            );
          }

          if (categories.error()) {
            return (
              <ListError
                message={apiErrorMessage(categories.error(), "类目加载失败", {
                  1005: "没有查看类目的权限",
                })}
                onRetry={() => categories.refetch()}
              />
            );
          }

          if (step() === 0) {
            return (
              <CreateBaseStep
                categories={wizard.categoryLeaves}
                categoryId={wizard.base.categoryId}
                onCategoryChange={wizard.changeCategory}
                brands={() => wizard.brands() ?? []}
                brandId={wizard.base.brandId}
                onBrandChange={wizard.base.brandId.set}
                name={wizard.base.name}
                onNameChange={wizard.base.name.set}
                subtitle={wizard.base.subtitle}
                onSubtitleChange={wizard.base.subtitle.set}
                description={wizard.base.description}
                onDescriptionChange={wizard.base.description.set}
              />
            );
          }

          if (step() === 1) {
            return (
              <CreateImagesStep
                images={wizard.imageState.images}
                uploading={wizard.imageState.uploading}
                error={wizard.imageState.error}
                canManage={wizard.canManageImages()}
                onUpload={wizard.imageState.chooseImages}
                onSetCover={wizard.imageState.setCover}
                onMove={wizard.imageState.move}
                onRemove={wizard.imageState.remove}
              />
            );
          }

          if (step() === 2) {
            return (
              <CreateAttributesStep
                attributes={() => wizard.categoryAttributes() ?? []}
                loading={() => wizard.categoryAttributes.loading()}
                error={() => wizard.categoryAttributes.error()}
                values={wizard.attributeValues}
                errorMessage={(error) =>
                  apiErrorMessage(error, "类目参数加载失败", {
                    1005: "没有查看类目参数的权限",
                  })
                }
                onChange={wizard.setAttribute}
                onRetry={() => wizard.categoryAttributes.refetch()}
              />
            );
          }

          return (
            <CreateSkuStep
              groups={wizard.skuGroups}
              loading={() => wizard.specGroups.loading()}
              error={() => wizard.specGroups.error()}
              errorMessage={(error) =>
                apiErrorMessage(error, "规格组加载失败", {
                  1005: "没有查看规格组的权限",
                })
              }
              onRetry={() => wizard.specGroups.refetch()}
              selectedGroupIds={wizard.skuState.selectedGroupIds}
              selectedValues={wizard.skuState.selectedValues}
              combinations={wizard.skuState.combinations}
              draft={wizard.skuState.draft}
              onToggleGroup={wizard.skuState.toggleGroup}
              onToggleValue={wizard.skuState.toggleValue}
              onDraftChange={wizard.skuState.setDraft}
            />
          );
        }}
      </Scroll>

      <CreateWizardFooter
        note={
          step() === 0
            ? "类目确定后不能修改"
            : step() === 1
              ? "图集保存后仍可在商品详情里编辑"
              : step() === 2
                ? "参数按类目定义后续还能编辑"
                : "提交后保存为草稿，可在详情里上架"
        }
        showPrev={step() > 0}
        showNext
        nextLabel={step() === 3 ? "创建商品" : "下一步"}
        nextDisabled={wizard.submitting()}
        nextBusy={wizard.submitting()}
        trailing=""
        onPrev={wizard.previous}
        onNext={wizard.next}
      />
    </View>
  );
}
