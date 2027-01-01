package tech.jarno.pingot;

import net.minecraft.ChatFormatting;
import net.minecraft.core.registries.Registries;
import net.minecraft.network.chat.Component;
import net.minecraft.resources.Identifier;
import net.minecraft.resources.ResourceKey;
import net.minecraft.world.food.FoodProperties;
import net.minecraft.world.item.Item;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.item.TooltipFlag;
import net.minecraft.world.item.component.TooltipDisplay;

import java.util.function.Consumer;

/** A pingot, raw or cooked, for Minecraft 26.x. That wolves eat it comes from the item tag {@code minecraft:meat}. */
public class PingotItem extends Item {

    private final PingotFood food;

    public PingotItem(PingotFood food) {
        super(new Properties().setId(key(food)).food(new FoodProperties.Builder()
                .nutrition(food.nutrition())
                .saturationModifier(food.saturationModifier())
                .build()).trimMaterial(ResourceKey.create(Registries.TRIM_MATERIAL, key(food).identifier())));
        this.food = food;
    }

    public static ResourceKey<Item> key(PingotFood food) {
        return ResourceKey.create(Registries.ITEM, Identifier.fromNamespaceAndPath(PingotFood.MOD_ID, food.id()));
    }

    @Override
    public void appendHoverText(ItemStack stack, TooltipContext context, TooltipDisplay display, Consumer<Component> tooltip, TooltipFlag flag) {
        super.appendHoverText(stack, context, display, tooltip, flag);
        tooltip.accept(Component.translatable(food.tooltipKey()).withStyle(ChatFormatting.GRAY));
    }
}
