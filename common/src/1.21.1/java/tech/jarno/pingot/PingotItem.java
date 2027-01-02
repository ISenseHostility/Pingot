package tech.jarno.pingot;

import net.minecraft.ChatFormatting;
import net.minecraft.core.registries.Registries;
import net.minecraft.network.chat.Component;
import net.minecraft.resources.ResourceKey;
import net.minecraft.resources.ResourceLocation;
import net.minecraft.sounds.SoundEvent;
import net.minecraft.world.food.FoodProperties;
import net.minecraft.world.item.Item;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.item.TooltipFlag;

import java.util.List;

/** A pingot, raw or cooked, for Minecraft 1.21.1. That wolves eat it comes from the item tag {@code minecraft:meat}. */
public class PingotItem extends Item {

    // Not in the registry: the game sends a sound like this to players by its name
    private static final SoundEvent EAT_SOUND = SoundEvent.createVariableRangeEvent(ResourceLocation.fromNamespaceAndPath(PingotFood.MOD_ID, PingotFood.EAT_SOUND));

    private final PingotFood food;

    public PingotItem(PingotFood food) {
        super(new Properties().food(new FoodProperties.Builder()
                .nutrition(food.nutrition())
                .saturationModifier(food.saturationModifier())
                .build()));
        this.food = food;
    }

    public static ResourceKey<Item> key(PingotFood food) {
        return ResourceKey.create(Registries.ITEM, ResourceLocation.fromNamespaceAndPath(PingotFood.MOD_ID, food.id()));
    }

    @Override
    public SoundEvent getEatingSound() {
        return EAT_SOUND;
    }

    @Override
    public void appendHoverText(ItemStack stack, TooltipContext context, List<Component> tooltip, TooltipFlag flag) {
        super.appendHoverText(stack, context, tooltip, flag);
        tooltip.add(Component.translatable(food.tooltipKey()).withStyle(ChatFormatting.GRAY));
    }
}
