package tech.jarno.pingot.fabric;

import net.fabricmc.fabric.api.creativetab.v1.CreativeModeTabEvents;
import net.minecraft.world.item.CreativeModeTabs;
import net.minecraft.world.item.Item;

final class FabricCreativeTab {

    private FabricCreativeTab() {
    }

    static void addToFoodAndDrinks(Item item) {
        CreativeModeTabEvents.modifyOutputEvent(CreativeModeTabs.FOOD_AND_DRINKS).register(output -> output.accept(item));
    }
}
